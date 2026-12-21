import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, ShieldCheck, Package, Truck, CheckCircle2, XCircle,
  User, Phone, MapPin, Calendar, ArrowLeft, RefreshCw, Box, ClipboardList,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type StatusFilter = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled' | 'all';

interface OrderItem {
  id: string;
  product_name: string;
  product_specifications: string | null;
  image_url: string | null;
  unit: string | null;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

interface Order {
  id: string;
  order_no: string;
  status: string;
  total_amount: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
  payment_method: string;
  admin_note: string | null;
  created_at: string;
  shipped_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  user: { email: string; full_name: string; phone: string | null } | null;
  order_items: OrderItem[];
}

const STATUS_META: Record<string, { label: string; className: string; icon: LucideIcon }> = {
  pending:   { label: '待发货', className: 'bg-amber-100 text-amber-700', icon: Package },
  paid:      { label: '已付款', className: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  shipped:   { label: '配送中', className: 'bg-purple-100 text-purple-700', icon: Truck },
  completed: { label: '已完成', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  cancelled: { label: '已取消', className: 'bg-gray-100 text-gray-600', icon: XCircle },
};

const PAYMENT_LABEL: Record<string, string> = { cod: '货到付款', online: '在线支付' };

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'pending', label: '待发货' },
  { id: 'shipped', label: '配送中' },
  { id: 'completed', label: '已完成' },
  { id: 'cancelled', label: '已取消' },
  { id: 'all', label: '全部' },
];

export function AdminOrders() {
  const { loading: authLoading, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchOrders();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin, filter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('orders')
        .select(`
          id, order_no, status, total_amount, recipient_name, recipient_phone,
          shipping_address, notes, payment_method, admin_note, created_at,
          shipped_at, completed_at, cancelled_at,
          user:users(email, full_name, phone),
          order_items(
            id, product_name, product_specifications, image_url,
            unit, unit_price, quantity, subtotal
          )
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setOrders((data || []) as unknown as Order[]);
    } catch (error) {
      console.error('Error fetching admin orders:', error);
      toast.error('加载订单列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleStatus = async (id: string, status: 'shipped' | 'completed' | 'cancelled') => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('admin_update_order_status', {
        p_order_id: id,
        p_status: status,
        p_note: noteDraft[id] || null,
      });
      if (error) throw error;

      toast.success(
        status === 'shipped' ? '已发货' : status === 'completed' ? '订单已完成' : '订单已取消，库存已退回'
      );
      setNoteDraft((prev) => ({ ...prev, [id]: '' }));
      fetchOrders();
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      toast.error('操作失败：' + message);
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    }) : '—';

  // 非管理员拦截
  if (!authLoading && !isAdmin) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <ShieldCheck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-2">无访问权限</p>
        <p className="text-gray-400 text-sm mb-5">该页面仅管理员可见</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
        >
          返回首页
        </button>
      </div>
    );
  }

  if (loading || authLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-8 text-white">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1 text-green-100 hover:text-white text-sm mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回首页
        </button>
        <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
          <ClipboardList className="h-9 w-9" /> 订单管理
        </h1>
        <p className="text-green-50 text-lg">查看并处理用户订单，发货 / 完成 / 取消</p>
      </div>

      {/* 状态筛选 */}
      <div className="bg-white rounded-xl shadow-md p-4 flex flex-wrap items-center gap-3">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-5 py-2 rounded-lg font-medium transition-all ${
              filter === f.id
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={fetchOrders}
          className="ml-auto flex items-center gap-1 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> 刷新
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">
            {filter === 'pending' ? '没有待发货的订单' : '暂无订单'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const meta = STATUS_META[order.status] || STATUS_META.pending;
            const StatusIcon = meta.icon;
            const canShip = order.status === 'pending' || order.status === 'paid';
            const canComplete = order.status === 'shipped';
            return (
              <div key={order.id} className="bg-white rounded-xl shadow-md overflow-hidden">
                {/* 卡片头 */}
                <div className="bg-gray-50 px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                    <div>
                      <span className="text-gray-500">订单号：</span>
                      <span className="font-mono font-medium text-gray-900">{order.order_no}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">下单时间：</span>
                      <span className="text-gray-700">{formatDate(order.created_at)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">支付方式：</span>
                      <span className="text-gray-700">{PAYMENT_LABEL[order.payment_method] || order.payment_method}</span>
                    </div>
                    <div className="flex items-center gap-1 text-gray-600">
                      <User className="h-4 w-4 text-gray-500" />
                      {order.user?.full_name || order.recipient_name || '—'}
                      {order.user?.email && <span className="text-gray-400">({order.user.email})</span>}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${meta.className}`}>
                    <StatusIcon className="h-4 w-4" /> {meta.label}
                  </span>
                </div>

                {/* 商品明细 */}
                <div className="px-6 py-4 space-y-3">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex gap-4 items-center">
                      <div className="w-14 h-14 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.product_name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Box className="h-6 w-6 text-gray-300" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">{item.product_name}</h4>
                        <p className="text-sm text-gray-500">{item.product_specifications}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">¥{item.subtotal.toFixed(2)}</p>
                        <p className="text-sm text-gray-500">¥{item.unit_price} × {item.quantity} {item.unit || ''}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 收货信息 + 时间线 */}
                <div className="px-6 py-4 bg-gray-50 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="flex items-center gap-1">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="font-medium text-gray-800">{order.recipient_name}</span>
                      <Phone className="h-4 w-4 text-gray-500 ml-3" />
                      <span className="font-medium text-gray-800">{order.recipient_phone}</span>
                    </p>
                    <p className="flex items-start gap-1">
                      <MapPin className="h-4 w-4 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-800">{order.shipping_address}</span>
                    </p>
                    {order.notes && <p><span className="text-gray-500">备注：</span>{order.notes}</p>}
                    {order.admin_note && <p><span className="text-gray-500">操作备注：</span>{order.admin_note}</p>}
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="flex items-center gap-1"><Calendar className="h-4 w-4 text-gray-500" /> 下单：{formatDate(order.created_at)}</p>
                    <p className="flex items-center gap-1"><Truck className="h-4 w-4 text-gray-500" /> 发货：{formatDate(order.shipped_at)}</p>
                    <p className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-gray-500" /> 完成：{formatDate(order.completed_at)}</p>
                    {order.cancelled_at && <p className="flex items-center gap-1 text-gray-500"><XCircle className="h-4 w-4" /> 取消：{formatDate(order.cancelled_at)}</p>}
                    <p className="pt-1 text-right">
                      <span className="text-gray-500 mr-2">实付</span>
                      <span className="text-xl font-bold text-green-600">¥{order.total_amount.toFixed(2)}</span>
                    </p>
                  </div>
                </div>

                {/* 操作区 */}
                <div className="px-6 py-4 border-t">
                  <input
                    type="text"
                    value={noteDraft[order.id] || ''}
                    onChange={(e) => setNoteDraft((prev) => ({ ...prev, [order.id]: e.target.value }))}
                    placeholder="操作备注（选填，如物流单号）"
                    className="w-full mb-3 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-sm"
                  />
                  <div className="flex flex-wrap gap-3">
                    {canShip && (
                      <button
                        onClick={() => handleStatus(order.id, 'shipped')}
                        disabled={processing === order.id}
                        className="flex items-center gap-1 px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium transition-colors"
                      >
                        {processing === order.id ? <Loader className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                        标记发货
                      </button>
                    )}
                    {canComplete && (
                      <button
                        onClick={() => handleStatus(order.id, 'completed')}
                        disabled={processing === order.id}
                        className="flex items-center gap-1 px-5 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium transition-colors"
                      >
                        {processing === order.id ? <Loader className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        标记完成
                      </button>
                    )}
                    {(canShip || canComplete) && (
                      <button
                        onClick={() => handleStatus(order.id, 'cancelled')}
                        disabled={processing === order.id}
                        className="flex items-center gap-1 px-5 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                      >
                        <XCircle className="h-4 w-4" /> 取消订单
                      </button>
                    )}
                    {!canShip && !canComplete && (
                      <span className="text-sm text-gray-400">该订单已终态，无可执行操作</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
