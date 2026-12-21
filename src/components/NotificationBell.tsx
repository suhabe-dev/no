import { useState, useEffect, useRef } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Bell, Package, CheckCircle2, XCircle, Info, Tractor, Wrench,
  Loader, CheckCheck, Inbox,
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

const formatTime = (iso: string) => {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
};

export function NotificationBell() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, type, title, content, related_order_id, related_rental_id, related_repair_id, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      const list = (data || []) as Notification[];
      setItems(list);
      setUnread(list.filter((n) => !n.is_read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  // 登录后才查；定时轮询，管理员发货后用户端能感知
  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnread(0);
      return;
    }
    fetchNotifications();
    const timer = window.setInterval(fetchNotifications, 30 * 1000);
    return () => window.clearInterval(timer);
  }, [user?.id]);

  // 点击外部关闭下拉
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) fetchNotifications();
  };

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      try {
        const { error } = await supabase.rpc('mark_notification_read', { p_id: n.id });
        if (error) throw error;
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
        setUnread((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.error('Error marking notification read:', error);
      }
    }
    setOpen(false);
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
      setUnread(0);
      toast.success('已全部标记为已读');
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      toast.error('操作失败：' + message);
    } finally {
      setMarkingAll(false);
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        onClick={toggleOpen}
        aria-label="消息通知"
        className="relative flex items-center justify-center w-10 h-10 rounded-lg hover:bg-green-100 text-gray-700 transition-all"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-2xl border border-gray-200 z-[60] overflow-hidden">
          {/* 头部 */}
          <div className="px-4 py-3 border-b flex items-center justify-between bg-gray-50">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-green-600" /> 消息通知
              {unread > 0 && <span className="text-xs text-green-600 font-normal">({unread} 条未读)</span>}
            </h3>
            {unread > 0 && (
              <button
                onClick={handleMarkAll}
                disabled={markingAll}
                className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 disabled:opacity-50 transition-colors"
              >
                {markingAll ? <Loader className="h-3 w-3 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
                全部已读
              </button>
            )}
          </div>

          {/* 列表 */}
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <div className="py-12 text-center">
                <Inbox className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                <p className="text-sm text-gray-400">暂无通知</p>
              </div>
            ) : (
              items.map((n) => {
                const isFailedVerification =
                  n.type === 'verification' && n.title.includes('未通过');
                const Icon = isFailedVerification ? XCircle : (TYPE_ICON[n.type] || Info);
                return (
                  <button
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`w-full text-left px-4 py-3 flex gap-3 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                      !n.is_read ? 'bg-green-50/60' : ''
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isFailedVerification
                        ? 'bg-red-100 text-red-600'
                        : n.type === 'order' ? 'bg-green-100 text-green-600'
                        : n.type === 'rental' ? 'bg-orange-100 text-orange-600'
                        : n.type === 'repair' ? 'bg-rose-100 text-rose-600'
                        : 'bg-blue-100 text-blue-600'
                    }`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${n.is_read ? 'text-gray-700' : 'text-gray-900 font-semibold'}`}>
                          {n.title}
                        </p>
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />}
                      </div>
                      {n.content && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.content}</p>}
                      <p className="text-[11px] text-gray-400 mt-1">{formatTime(n.created_at)}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* 底部 */}
          {items.length > 0 && (
            <button
              onClick={() => { setOpen(false); navigate('/notifications'); }}
              className="w-full py-2.5 text-center text-sm text-green-600 hover:bg-green-50 transition-colors border-t"
            >
              查看全部通知
            </button>
          )}
        </div>
      )}
    </div>
  );
}
