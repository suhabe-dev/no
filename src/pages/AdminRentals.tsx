import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, ShieldCheck, Tractor, CheckCircle2, XCircle, Clock,
  User, Phone, MapPin, Calendar, ArrowLeft, RefreshCw, Truck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type StatusFilter = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'all';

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
  machinery: { name: string; model: string; daily_rate: number; monthly_rate: number } | null;
  renter: { email: string; full_name: string; phone: string | null } | null;
}

const STATUS_META: Record<string, { label: string; className: string; icon: LucideIcon }> = {
  pending:   { label: '待确认', className: 'bg-amber-100 text-amber-700', icon: Clock },
  confirmed: { label: '已确认', className: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  completed: { label: '已完成', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  cancelled: { label: '已取消', className: 'bg-gray-100 text-gray-600', icon: XCircle },
};

const RENTAL_LABEL: Record<string, string> = { daily: '按天', monthly: '按月' };

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'pending', label: '待确认' },
  { id: 'confirmed', label: '已确认' },
  { id: 'completed', label: '已完成' },
  { id: 'cancelled', label: '已取消' },
  { id: 'all', label: '全部' },
];

const fmt = (d: string) => new Date(d).toLocaleString('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const fmtDate = (d: string) => new Date(d).toLocaleDateString('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit',
});

export function AdminRentals() {
  const { loading: authLoading, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!authLoading && isAdmin) {
        setLoading(true);
        try {
          let query = supabase
            .from('machinery_rentals')
            .select(`
              id, start_date, end_date, rental_days, rental_type, total_cost,
              status, with_operator, work_location, contact_name, contact_phone,
              delivery_required, delivery_address, admin_note, created_at,
              confirmed_at, completed_at, cancelled_at,
              machinery(name, model, daily_rate, monthly_rate),
              renter:users(email, full_name, phone)
            `)
            .order('created_at', { ascending: false });
          if (filter !== 'all') query = query.eq('status', filter);
          const { data, error } = await query;
          if (error) throw error;
          setRentals((data || []) as unknown as Rental[]);
        } catch (error) {
          console.error('Error fetching rentals:', error);
          toast.error('加载租赁列表失败');
        } finally {
          setLoading(false);
        }
      } else if (!authLoading) {
        setLoading(false);
      }
    };
    load();
  }, [authLoading, isAdmin, filter, toast, refreshKey]);

  const handleStatus = async (id: string, status: 'confirmed' | 'completed' | 'cancelled') => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('update_rental_status', {
        p_rental_id: id,
        p_status: status,
        p_note: noteDraft[id] || null,
      });
      if (error) throw error;
      toast.success('状态已更新');
      setRentals((prev) => prev.filter((r) => r.id !== id));
    } catch (error) {
      toast.error('更新失败：' + (getErrorMessage(error)));
    } finally {
      setProcessing(null);
    }
  };

  if (!authLoading && !isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <ShieldCheck className="h-12 w-12 text-gray-300" />
        <p className="text-gray-600">你没有管理员权限</p>
        <button onClick={() => navigate('/')} className="px-6 py-2 bg-green-600 text-white rounded-lg">
          返回首页
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-200 rounded-lg">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-amber-600" />
              租赁管理
            </h1>
            <p className="text-sm text-gray-500 mt-1">处理农机租赁预约</p>
          </div>
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            className="p-2 hover:bg-gray-200 rounded-lg"
            title="刷新"
          >
            <RefreshCw className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* 筛选 */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                filter === f.id
                  ? 'bg-green-600 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader className="h-8 w-8 animate-spin text-green-600" />
          </div>
        ) : rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-20 text-center">
            <Tractor className="h-14 w-14 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">没有{filter === 'all' ? '' : STATUS_META[filter]?.label}的租赁记录</p>
          </div>
        ) : (
          <div className="space-y-4">
            {rentals.map((r) => {
              const status = STATUS_META[r.status] || STATUS_META.pending;
              const StatusIcon = status.icon;
              return (
                <div key={r.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                        <Tractor className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {r.machinery?.name || '农机'}
                          {r.machinery?.model && <span className="text-sm font-normal text-gray-500 ml-2">{r.machinery.model}</span>}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">预约于 {fmt(r.created_at)}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 flex-shrink-0 ${status.className}`}>
                      <StatusIcon className="h-4 w-4" />{status.label}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <p className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">租户：</span>
                        <span className="text-gray-900">{r.renter?.full_name || r.contact_name || r.renter?.email || '-'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">电话：</span>
                        <span className="text-gray-900">{r.contact_phone || r.renter?.phone || '-'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">租期：</span>
                        <span className="text-gray-900">{fmtDate(r.start_date)} ~ {fmtDate(r.end_date)}（{r.rental_days}天·{RENTAL_LABEL[r.rental_type || 'daily']}）</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">作业地点：</span>
                        <span className="text-gray-900">{r.work_location || '-'}</span>
                      </p>
                      {r.with_operator && (
                        <p className="flex items-center gap-2 text-green-700"><User className="h-4 w-4" />含农机手服务</p>
                      )}
                      {r.delivery_required && (
                        <p className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-500">需配送：</span>{r.delivery_address || '-'}
                        </p>
                      )}
                    </div>

                    {r.admin_note && (
                      <p className="mt-3 px-3 py-2 bg-blue-50 text-blue-700 text-sm rounded-lg">备注：{r.admin_note}</p>
                    )}

                    {(r.status === 'pending' || r.status === 'confirmed') && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <input
                          type="text"
                          value={noteDraft[r.id] || ''}
                          onChange={(e) => setNoteDraft((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="备注（可选，会通知租户）"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-green-500 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          {r.status === 'pending' && (
                            <button
                              onClick={() => handleStatus(r.id, 'confirmed')}
                              disabled={processing === r.id}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-4 w-4" />确认接单
                            </button>
                          )}
                          {r.status === 'confirmed' && (
                            <button
                              onClick={() => handleStatus(r.id, 'completed')}
                              disabled={processing === r.id}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-4 w-4" />标记完成
                            </button>
                          )}
                          <button
                            onClick={() => handleStatus(r.id, 'cancelled')}
                            disabled={processing === r.id}
                            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50 flex items-center gap-1"
                          >
                            <XCircle className="h-4 w-4" />取消
                          </button>
                        </div>
                      </div>
                    )}
                    <p className="text-right text-sm text-gray-500 mt-3">
                      费用 <span className="text-lg font-bold text-green-600">¥{r.total_cost.toFixed(2)}</span>
                    </p>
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
