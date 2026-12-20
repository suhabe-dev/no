import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, Package, ArrowLeft, Box, CheckCircle2, XCircle,
} from 'lucide-react';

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
  order_items: OrderItem[];
}

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending: { label: '待发货', className: 'bg-amber-100 text-amber-700' },
  paid: { label: '已付款', className: 'bg-blue-100 text-blue-700' },
  shipped: { label: '配送中', className: 'bg-purple-100 text-purple-700' },
  completed: { label: '已完成', className: 'bg-green-100 text-green-700' },
  cancelled: { label: '已取消', className: 'bg-gray-100 text-gray-600' },
};

const PAYMENT_LABEL: Record<string, string> = {
  cod: '货到付款',
  online: '在线支付',
};

export function Orders() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchOrders();
      // 从结算页跳转过来时高亮刚下的订单
      const newOrderId = (location.state as { newOrderId?: string } | null)?.newOrderId;
      if (newOrderId) setHighlightId(newOrderId);
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id, order_no, status, total_amount,
          recipient_name, recipient_phone, shipping_address,
          notes, payment_method, admin_note, created_at,
          shipped_at, completed_at, cancelled_at,
          order_items(
            id, product_name, product_specifications, image_url,
            unit, unit_price, quantity, subtotal
          )
        `)
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data || []) as unknown as Order[]);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('加载订单失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id: string) => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('cancel_order', { p_order_id: id });
      if (error) throw error;
      toast.success('订单已取消，占用的库存已退回');
      fetchOrders();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error('取消失败：' + message);
    } finally {
      setProcessing(null);
    }
  };

  const handleConfirmReceipt = async (id: string) => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('confirm_receipt', { p_order_id: id });
      if (error) throw error;
      toast.success('已确认收货，订单完成');
      fetchOrders();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error('操作失败：' + message);
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  };

  // 状态进度：已下单 → 已发货 → 已完成（取消单显示取消节点）
  const renderTimeline = (order: Order) => {
    const cancelled = order.status === 'cancelled';
    const steps = cancelled
      ? [
          { label: '已下单', done: true, date: formatDate(order.created_at) },
          { label: '已取消', done: true, date: order.cancelled_at ? formatDate(order.cancelled_at) : '' },
        ]
      : [
          { label: '已下单', done: true, date: formatDate(order.created_at) },
          { label: '已发货', done: !!order.shipped_at, date: order.shipped_at ? formatDate(order.shipped_at) : '' },
          { label: '已完成', done: !!order.completed_at, date: order.completed_at ? formatDate(order.completed_at) : '' },
        ];
    return (
      <div className="flex items-start py-1">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${
                step.done ? (cancelled ? 'bg-gray-500' : 'bg-green-600') : 'bg-gray-200'
              }`}>
                {step.done ? <CheckCircle2 className="h-4 w-4" /> : <span className="w-2 h-2 rounded-full bg-gray-400" />}
              </div>
              <span className={`text-xs mt-1 whitespace-nowrap ${step.done ? 'text-gray-700' : 'text-gray-400'}`}>
                {step.label}
              </span>
              <span className="text-xs text-gray-400">{step.date}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mt-[-14px] ${steps[i + 1].done ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>
    );
  };

  if (!user) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-4">请先登录查看订单</p>
        <button
          onClick={() => navigate('/auth')}
          className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
        >
          去登录
        </button>
      </div>
    );
  }

  if (loading) {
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
          onClick={() => navigate('/supplies')}
          className="flex items-center gap-1 text-green-100 hover:text-white text-sm mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 继续选购
        </button>
        <h1 className="text-4xl font-bold mb-3">我的订单</h1>
        <p className="text-green-50 text-lg">共 {orders.length} 笔订单</p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <Package className="h-20 w-20 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg mb-2">还没有订单</p>
          <p className="text-gray-500 text-sm mb-5">去挑选农资，下第一单吧</p>
          <button
            onClick={() => navigate('/supplies')}
            className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
          >
            去选购农资
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const status = STATUS_MAP[order.status] || {
              label: order.status,
              className: 'bg-gray-100 text-gray-600',
            };
            const isNew = order.id === highlightId;
            return (
              <div
                key={order.id}
                className={`bg-white rounded-xl shadow-md overflow-hidden ${isNew ? 'ring-2 ring-green-400' : ''}`}
              >
                {/* 订单头 */}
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
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </div>

                {/* 状态进度 */}
                <div className="px-6 pt-4">{renderTimeline(order)}</div>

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
                        <p className="text-sm text-gray-500">
                          ¥{item.unit_price} × {item.quantity} {item.unit || ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 收货信息 + 总额 */}
                <div className="px-6 py-4 bg-gray-50 border-t flex flex-wrap items-end justify-between gap-4">
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>
                      <span className="text-gray-500">收货人：</span>
                      <span className="font-medium text-gray-800">{order.recipient_name}</span>
                      <span className="ml-3 text-gray-500">电话：</span>
                      <span className="font-medium text-gray-800">{order.recipient_phone}</span>
                    </p>
                    <p className="flex items-start gap-1 max-w-xl">
                      <span className="text-gray-500 flex-shrink-0">地址：</span>
                      <span className="text-gray-800">{order.shipping_address}</span>
                    </p>
                    {order.notes && (
                      <p><span className="text-gray-500">备注：</span>{order.notes}</p>
                    )}
                    {order.admin_note && (
                      <p><span className="text-gray-500">物流备注：</span>{order.admin_note}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-gray-500 text-sm mr-2">实付</span>
                    <span className="text-2xl font-bold text-green-600">¥{order.total_amount.toFixed(2)}</span>
                    <div className="flex flex-wrap gap-2 justify-end mt-3">
                      {order.status === 'shipped' && (
                        <button
                          onClick={() => handleConfirmReceipt(order.id)}
                          disabled={processing === order.id}
                          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
                        >
                          {processing === order.id ? <Loader className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                          确认收货
                        </button>
                      )}
                      {(order.status === 'pending' || order.status === 'paid') && (
                        <button
                          onClick={async () => {
                            if (await toast.confirm('确定取消该订单？占用的库存会退回。')) {
                              handleCancel(order.id);
                            }
                          }}
                          disabled={processing === order.id}
                          className="flex items-center gap-1 px-4 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 text-sm font-medium transition-colors"
                        >
                          <XCircle className="h-4 w-4" /> 取消订单
                        </button>
                      )}
                    </div>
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
