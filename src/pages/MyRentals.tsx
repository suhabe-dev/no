import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, Tractor, ArrowLeft, Calendar, MapPin, User, Phone,
  CheckCircle2, XCircle, Clock, Truck,
} from 'lucide-react';

interface Rental {
  id: string;
  start_date: string;
  end_date: string;
  rental_days: number;
  rental_type: string | null;
  total_cost: number;
  status: string;
  with_operator: boolean;
  work_location: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  delivery_required: boolean;
  delivery_address: string | null;
  admin_note: string | null;
  created_at: string;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  machinery: {
    name: string;
    model: string;
    image_url: string | null;
    location: string | null;
    daily_rate: number;
    monthly_rate: number;
  } | null;
}

const STATUS_MAP: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  pending: { label: '待确认', className: 'bg-amber-100 text-amber-700', icon: Clock },
  confirmed: { label: '已确认', className: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  completed: { label: '已完成', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  cancelled: { label: '已取消', className: 'bg-gray-100 text-gray-600', icon: XCircle },
};

const RENTAL_LABEL: Record<string, string> = {
  daily: '按天租赁',
  monthly: '按月租赁',
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
  });
};

const formatTime = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
};

export function MyRentals() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    const state = location.state as { newRentalId?: string } | null;
    if (state?.newRentalId) setHighlightId(state.newRentalId);
  }, [location.state]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchRentals = async () => {
      try {
        const { data, error } = await supabase
          .from('machinery_rentals')
          .select(`
            id, start_date, end_date, rental_days, rental_type, total_cost,
            status, with_operator, work_location, contact_name, contact_phone,
            delivery_required, delivery_address, admin_note, created_at,
            confirmed_at, completed_at, cancelled_at,
            machinery(name, model, image_url, location, daily_rate, monthly_rate)
          `)
          .eq('renter_id', user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (!cancelled) setRentals((data || []) as unknown as Rental[]);
      } catch (error) {
        if (!cancelled) {
          const msg = (error as { message?: string })?.message || (error instanceof Error ? error.message : String(error));
          toast.error('加载租赁记录失败：' + msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchRentals();
    return () => { cancelled = true; };
  }, [user, toast]);

  const handleCancel = async (id: string) => {
    if (!await toast.confirm('确定取消这笔租赁预约吗？取消后将无法恢复。')) return;
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('cancel_rental', { p_rental_id: id });
      if (error) throw error;
      toast.success('租赁预约已取消');
      setRentals((prev) => prev.map((r) =>
        r.id === id ? { ...r, status: 'cancelled', cancelled_at: new Date().toISOString() } : r
      ));
    } catch (error) {
      toast.error('取消失败：' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setProcessing(null);
    }
  };

  const renderTimeline = (r: Rental) => {
    const nodes = [
      { label: '已预约', time: r.created_at, done: true },
      { label: '已确认', time: r.confirmed_at, done: !!r.confirmed_at },
      { label: '已完成', time: r.completed_at, done: !!r.completed_at },
    ];
    if (r.status === 'cancelled') {
      nodes[nodes.length - 1] = {
        label: '已取消', time: r.cancelled_at || '', done: true,
      };
    }
    return (
      <div className="flex items-center gap-1 mt-4 pt-4 border-t border-gray-100">
        {nodes.map((n, i) => (
          <div key={n.label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${
                n.done ? 'bg-green-500' : 'bg-gray-300'
              }`}>
                {n.done ? '✓' : i + 1}
              </div>
              <span className={`text-xs mt-1 whitespace-nowrap ${n.done ? 'text-green-700' : 'text-gray-400'}`}>
                {n.label}
              </span>
              {n.time && <span className="text-[10px] text-gray-400">{formatTime(n.time)}</span>}
            </div>
            {i < nodes.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 ${nodes[i + 1].done ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <Tractor className="h-12 w-12 text-gray-300" />
        <p className="text-gray-600">请先登录查看租赁记录</p>
        <button
          onClick={() => navigate('/auth')}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          去登录
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">我的租赁</h1>
            <p className="text-sm text-gray-500 mt-1">查看农机租赁预约进度</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader className="h-8 w-8 animate-spin text-green-600" />
          </div>
        ) : rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-20 text-center">
            <Tractor className="h-14 w-14 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">还没有租赁记录</p>
            <button
              onClick={() => navigate('/machinery-rental')}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              去挑选农机
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {rentals.map((r) => {
              const status = STATUS_MAP[r.status] || STATUS_MAP.pending;
              const StatusIcon = status.icon;
              return (
                <div
                  key={r.id}
                  className={`bg-white rounded-xl shadow-sm overflow-hidden transition-all ${
                    highlightId === r.id ? 'ring-2 ring-green-500' : ''
                  }`}
                >
                  <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                        <Tractor className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {r.machinery?.name || '农机租赁'}
                          {r.machinery?.model && (
                            <span className="text-sm font-normal text-gray-500 ml-2">{r.machinery.model}</span>
                          )}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          预约于 {formatTime(r.created_at)}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 flex-shrink-0 ${status.className}`}>
                      <StatusIcon className="h-4 w-4" />
                      {status.label}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">租赁时间：</span>
                        <span className="text-gray-900">{formatDate(r.start_date)} 至 {formatDate(r.end_date)}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">租期：</span>
                        <span className="text-gray-900">
                          {r.rental_days} 天 · {RENTAL_LABEL[r.rental_type || 'daily'] || '按天租赁'}
                        </span>
                      </p>
                      {r.work_location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-500">作业地点：</span>
                          <span className="text-gray-900">{r.work_location}</span>
                        </p>
                      )}
                      {r.contact_name && (
                        <p className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-500">联系人：</span>
                          <span className="text-gray-900">{r.contact_name}</span>
                          {r.contact_phone && (
                            <span className="text-gray-500 flex items-center gap-1 ml-2">
                              <Phone className="h-3 w-3" />{r.contact_phone}
                            </span>
                          )}
                        </p>
                      )}
                      {r.with_operator && (
                        <p className="flex items-center gap-2 text-green-700">
                          <User className="h-4 w-4" />含农机手服务
                        </p>
                      )}
                      {r.delivery_required && r.delivery_address && (
                        <p className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-500">配送至：</span>
                          <span className="text-gray-900">{r.delivery_address}</span>
                        </p>
                      )}
                    </div>

                    {r.admin_note && (
                      <p className="mt-3 px-3 py-2 bg-blue-50 text-blue-700 text-sm rounded-lg">
                        管理员备注：{r.admin_note}
                      </p>
                    )}

                    {renderTimeline(r)}

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-sm text-gray-500">
                        预计费用 <span className="text-xl font-bold text-green-600">¥{r.total_cost.toFixed(2)}</span>
                      </span>
                      {r.status === 'pending' && (
                        <button
                          onClick={() => handleCancel(r.id)}
                          disabled={processing === r.id}
                          className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50"
                        >
                          {processing === r.id ? '处理中...' : '取消预约'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
