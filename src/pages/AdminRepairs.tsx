import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, ShieldCheck, Wrench, CheckCircle2, XCircle, Clock,
  User, Phone, MapPin, ArrowLeft, RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type StatusFilter = 'matching' | 'accepted' | 'in_progress' | 'completed' | 'cancelled' | 'all';

interface Technician {
  id: string;
  name: string;
  phone: string;
  specialties: string[] | null;
  available: boolean | null;
}

interface RepairOrder {
  id: string;
  machinery_type: string;
  fault_description: string;
  urgency_level: string;
  location: string;
  contact_name: string;
  contact_phone: string;
  status: string;
  technician_id: string | null;
  estimated_arrival: string | null;
  actual_arrival: string | null;
  completion_time: string | null;
  total_cost: number;
  payment_status: string | null;
  created_at: string;
  user: { email: string; full_name: string; phone: string | null } | null;
  technician: { name: string; phone: string } | null;
}

const STATUS_META: Record<string, { label: string; className: string; icon: LucideIcon }> = {
  matching:    { label: '匹配师傅中', className: 'bg-amber-100 text-amber-700', icon: Clock },
  accepted:    { label: '师傅已接单', className: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  in_progress: { label: '维修中', className: 'bg-purple-100 text-purple-700', icon: Wrench },
  completed:   { label: '已完成', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  cancelled:   { label: '已取消', className: 'bg-gray-100 text-gray-600', icon: XCircle },
};

const URGENCY_META: Record<string, { label: string; className: string }> = {
  low: { label: '低', className: 'bg-gray-100 text-gray-600' },
  medium: { label: '中', className: 'bg-blue-100 text-blue-700' },
  high: { label: '高', className: 'bg-red-100 text-red-700' },
};

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'matching', label: '待派单' },
  { id: 'accepted', label: '已接单' },
  { id: 'in_progress', label: '维修中' },
  { id: 'completed', label: '已完成' },
  { id: 'cancelled', label: '已取消' },
  { id: 'all', label: '全部' },
];

const fmt = (d: string) => new Date(d).toLocaleString('zh-CN', {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

export function AdminRepairs() {
  const { loading: authLoading, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('matching');
  const [processing, setProcessing] = useState<string | null>(null);
  const [techDraft, setTechDraft] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!authLoading && isAdmin) {
        setLoading(true);
        try {
          const [orderRes, techRes] = await Promise.all([
            (() => {
              let q = supabase
                .from('repair_orders')
                .select(`
                  id, machinery_type, fault_description, urgency_level, location,
                  contact_name, contact_phone, status, technician_id,
                  estimated_arrival, actual_arrival, completion_time,
                  total_cost, payment_status, created_at,
                  user:users(email, full_name, phone),
                  technician:technicians(name, phone)
                `)
                .order('created_at', { ascending: false });
              if (filter !== 'all') q = q.eq('status', filter);
              return q;
            })(),
            supabase.from('technicians').select('id, name, phone, specialties, available').eq('available', true),
          ]);
          if (orderRes.error) throw orderRes.error;
          if (techRes.error) throw techRes.error;
          setOrders((orderRes.data || []) as unknown as RepairOrder[]);
          setTechnicians((techRes.data || []) as Technician[]);
        } catch (error) {
          console.error('Error fetching repair orders:', error);
          toast.error('加载维修工单失败');
        } finally {
          setLoading(false);
        }
      } else if (!authLoading) {
        setLoading(false);
      }
    };
    load();
  }, [authLoading, isAdmin, filter, toast, refreshKey]);

  const handleStatus = async (
    id: string,
    status: 'accepted' | 'in_progress' | 'completed' | 'cancelled',
    techId?: string | null,
  ) => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('update_repair_order', {
        p_order_id: id,
        p_status: status,
        p_technician_id: techId || null,
        p_note: noteDraft[id] || null,
      });
      if (error) throw error;
      toast.success('工单状态已更新');
      setOrders((prev) => prev.filter((o) => o.id !== id));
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
              维修工单管理
            </h1>
            <p className="text-sm text-gray-500 mt-1">派单、推进维修进度、处理工单</p>
          </div>
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            className="p-2 hover:bg-gray-200 rounded-lg"
            title="刷新"
          >
            <RefreshCw className="h-5 w-5 text-gray-600" />
          </button>
        </div>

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
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-20 text-center">
            <Wrench className="h-14 w-14 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">没有{filter === 'all' ? '' : STATUS_META[filter]?.label}的工单</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => {
              const status = STATUS_META[o.status] || STATUS_META.matching;
              const StatusIcon = status.icon;
              const urgency = URGENCY_META[o.urgency_level] || URGENCY_META.medium;
              return (
                <div key={o.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
                        <Wrench className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {o.machinery_type}
                          <span className={`ml-2 text-xs px-2 py-0.5 rounded ${urgency.className}`}>
                            {urgency.label}紧急度
                          </span>
                        </p>
                        <p className="text-xs text-gray-400 mt-1">提交于 {fmt(o.created_at)}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 flex-shrink-0 ${status.className}`}>
                      <StatusIcon className="h-4 w-4" />{status.label}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-sm text-gray-700 mb-3">
                      <span className="text-gray-500">故障描述：</span>{o.fault_description}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <p className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">报修人：</span>
                        <span className="text-gray-900">{o.user?.full_name || o.contact_name || o.user?.email || '-'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">电话：</span>
                        <span className="text-gray-900">{o.contact_phone || o.user?.phone || '-'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">地点：</span>
                        <span className="text-gray-900">{o.location}</span>
                      </p>
                      {o.technician && (
                        <p className="flex items-center gap-2 text-blue-700">
                          <User className="h-4 w-4" />
                          <span>师傅：</span>{o.technician.name}（{o.technician.phone}）
                        </p>
                      )}
                    </div>

                    {o.status !== 'completed' && o.status !== 'cancelled' && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        {o.status === 'matching' && (
                          <div className="mb-3">
                            <label className="block text-sm text-gray-600 mb-1">选择维修师傅</label>
                            <select
                              value={techDraft[o.id] || ''}
                              onChange={(e) => setTechDraft((prev) => ({ ...prev, [o.id]: e.target.value }))}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                            >
                              <option value="">请选择空闲师傅</option>
                              {technicians.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} · {t.phone}
                                  {t.specialties?.length ? ` · ${t.specialties.join('/')}` : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <input
                          type="text"
                          value={noteDraft[o.id] || ''}
                          onChange={(e) => setNoteDraft((prev) => ({ ...prev, [o.id]: e.target.value }))}
                          placeholder="进度说明（可选，会通知用户）"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-green-500 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          {o.status === 'matching' && (
                            <button
                              onClick={() => handleStatus(o.id, 'accepted', techDraft[o.id])}
                              disabled={processing === o.id}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-4 w-4" />派单接单
                            </button>
                          )}
                          {o.status === 'accepted' && (
                            <button
                              onClick={() => handleStatus(o.id, 'in_progress')}
                              disabled={processing === o.id}
                              className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              <Wrench className="h-4 w-4" />开始维修
                            </button>
                          )}
                          {o.status === 'in_progress' && (
                            <button
                              onClick={() => handleStatus(o.id, 'completed')}
                              disabled={processing === o.id}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-4 w-4" />完成维修
                            </button>
                          )}
                          <button
                            onClick={() => handleStatus(o.id, 'cancelled')}
                            disabled={processing === o.id}
                            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50 flex items-center gap-1"
                          >
                            <XCircle className="h-4 w-4" />取消工单
                          </button>
                        </div>
                      </div>
                    )}
                    <p className="text-right text-sm text-gray-500 mt-3">
                      预估费用 <span className="text-lg font-bold text-green-600">¥{o.total_cost.toFixed(2)}</span>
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
