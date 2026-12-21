import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, Bell, Package, CheckCircle2, XCircle, Info, Tractor, Wrench,
  CheckCheck, Inbox, ArrowLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Notification {
  id: string;
  type: string;
  title: string;
  content: string | null;
  related_order_id: string | null;
  related_rental_id: string | null;
  related_repair_id: string | null;
  is_read: boolean;
  created_at: string;
}

const TYPE_ICON: Record<string, LucideIcon> = {
  order: Package,
  verification: CheckCircle2,
  system: Info,
  rental: Tractor,
  repair: Wrench,
};

export function Notifications() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchItems = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, type, title, content, related_order_id, related_rental_id, related_repair_id, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      setItems((data || []) as Notification[]);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast.error('加载通知失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, [user?.id]);

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      try {
        const { error } = await supabase.rpc('mark_notification_read', { p_id: n.id });
        if (error) throw error;
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      } catch (error) {
        console.error('Error marking notification read:', error);
      }
    }
    if (n.related_repair_id) {
      navigate('/maintenance', { state: { highlightOrderId: n.related_repair_id, tab: 'tracking' } });
    } else if (n.related_rental_id) {
      navigate('/my-rentals', { state: { newRentalId: n.related_rental_id } });
    } else if (n.related_order_id) {
      navigate('/orders', { state: { newOrderId: n.related_order_id } });
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      const { error } = await supabase.rpc('mark_notifications_read_all');
      if (error) throw error;
      setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      toast.success('已全部标记为已读');
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      toast.error('操作失败：' + message);
    } finally {
      setMarkingAll(false);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });

  if (!user) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <Bell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-4">请先登录查看消息</p>
        <button
          onClick={() => navigate('/auth')}
          className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
        >
          去登录
        </button>
      </div>
    );
  }

  const unread = items.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-8 text-white">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1 text-green-100 hover:text-white text-sm mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回首页
        </button>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
              <Bell className="h-9 w-9" /> 消息通知
            </h1>
            <p className="text-green-50 text-lg">
              {unread > 0 ? `有 ${unread} 条未读消息` : '所有消息已读'}
            </p>
          </div>
          {unread > 0 && (
            <button
              onClick={handleMarkAll}
              disabled={markingAll}
              className="flex items-center gap-1 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-50 text-white font-medium transition-colors"
            >
              {markingAll ? <Loader className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
              全部已读
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <Inbox className="h-20 w-20 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg mb-2">暂无通知</p>
          <p className="text-gray-500 text-sm">订单状态更新后，消息会显示在这里</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          {items.map((n) => {
            const isFailedVerification =
              n.type === 'verification' && n.title.includes('未通过');
            const Icon = isFailedVerification ? XCircle : (TYPE_ICON[n.type] || Info);
            return (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={`w-full text-left px-6 py-5 flex gap-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                  !n.is_read ? 'bg-green-50/50' : ''
                }`}
              >
                <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isFailedVerification
                    ? 'bg-red-100 text-red-600'
                    : n.type === 'order' ? 'bg-green-100 text-green-600'
                    : n.type === 'rental' ? 'bg-orange-100 text-orange-600'
                    : n.type === 'repair' ? 'bg-rose-100 text-rose-600'
                    : 'bg-blue-100 text-blue-600'
                }`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-base ${n.is_read ? 'text-gray-700' : 'text-gray-900 font-semibold'}`}>
                      {n.title}
                    </p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-green-500" />}
                      <span className="text-xs text-gray-400">{formatDate(n.created_at)}</span>
                    </div>
                  </div>
                  {n.content && <p className="text-sm text-gray-500 mt-1">{n.content}</p>}
                  {n.related_order_id && (
                    <p className="text-xs text-green-600 mt-2">点击查看详情 →</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
