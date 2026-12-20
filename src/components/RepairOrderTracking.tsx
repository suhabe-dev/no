import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Clock, User, Phone, CheckCircle, Loader, FileText, Package, CreditCard, MapPin } from 'lucide-react';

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
  completion_time: string | null;
  total_cost: number;
  payment_status: string;
  created_at: string;
}

interface Technician {
  id: string;
  name: string;
  phone: string;
  rating: number;
}

interface ProgressUpdate {
  id: string;
  status: string;
  message: string;
  created_at: string;
  photos: string[];
}

interface RepairItem {
  id: string;
  item_name: string;
  item_type: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export function RepairOrderTracking({ highlightOrderId }: { highlightOrderId?: string | null } = {}) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<RepairOrder | null>(null);
  const [technician, setTechnician] = useState<Technician | null>(null);
  const [progressUpdates, setProgressUpdates] = useState<ProgressUpdate[]>([]);
  const [repairItems, setRepairItems] = useState<RepairItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  useEffect(() => {
    if (selectedOrder) {
      fetchOrderDetails();
    }
  }, [selectedOrder]);

  const fetchOrders = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('repair_orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
      if (data && data.length > 0) {
        const highlighted = highlightOrderId
          ? data.find((o) => o.id === highlightOrderId)
          : null;
        setSelectedOrder(highlighted || data[0]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderDetails = async () => {
    if (!selectedOrder) return;

    try {
      if (selectedOrder.technician_id) {
        const { data: techData } = await supabase
          .from('technicians')
          .select('*')
          .eq('id', selectedOrder.technician_id)
          .single();
        setTechnician(techData);
      } else {
        setTechnician(null);
      }

      const { data: progressData } = await supabase
        .from('repair_progress_updates')
        .select('*')
        .eq('order_id', selectedOrder.id)
        .order('created_at', { ascending: true });
      setProgressUpdates(progressData || []);

      const { data: itemsData } = await supabase
        .from('repair_items')
        .select('*')
        .eq('order_id', selectedOrder.id);
      setRepairItems(itemsData || []);
    } catch (error) {
      console.error('Error fetching order details:', error);
    }
  };

  const getStatusInfo = (status: string) => {
    const statusMap: { [key: string]: { label: string; color: string; icon: JSX.Element } } = {
      matching: { label: '匹配师傅中', color: 'bg-yellow-100 text-yellow-800', icon: <Loader className="h-5 w-5 animate-spin" /> },
      accepted: { label: '师傅已接单', color: 'bg-blue-100 text-blue-800', icon: <User className="h-5 w-5" /> },
      in_progress: { label: '维修中', color: 'bg-purple-100 text-purple-800', icon: <Clock className="h-5 w-5" /> },
      completed: { label: '维修完成', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-5 w-5" /> },
      cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-800', icon: <CheckCircle className="h-5 w-5" /> },
    };
    return statusMap[status] || statusMap['matching'];
  };

  const getUrgencyLabel = (level: string) => {
    const labels: { [key: string]: string } = {
      low: '不紧急',
      medium: '一般',
      high: '紧急',
      emergency: '特急',
    };
    return labels[level] || level;
  };

  const getUrgencyColor = (level: string) => {
    const colors: { [key: string]: string } = {
      low: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      emergency: 'bg-red-100 text-red-800',
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-8 w-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">暂无维修订单</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">我的维修订单</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => {
            const statusInfo = getStatusInfo(order.status);
            return (
              <div
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedOrder?.id === order.id
                    ? 'border-orange-600 bg-orange-50'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-800">{order.machinery_type}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusInfo.color}`}>
                    {statusInfo.label}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2 line-clamp-2">{order.fault_description}</p>
                <div className="text-xs text-gray-500">
                  {new Date(order.created_at).toLocaleString('zh-CN')}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedOrder && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">订单详情</h2>
            <span className={`px-4 py-2 rounded-lg font-medium ${getStatusInfo(selectedOrder.status).color}`}>
              {getStatusInfo(selectedOrder.status).label}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">农机类型</label>
                <p className="text-gray-800">{selectedOrder.machinery_type}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">紧急程度</label>
                <p>
                  <span className={`text-xs px-3 py-1 rounded-full ${getUrgencyColor(selectedOrder.urgency_level)}`}>
                    {getUrgencyLabel(selectedOrder.urgency_level)}
                  </span>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">故障描述</label>
                <p className="text-gray-800">{selectedOrder.fault_description}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  位置信息
                </label>
                <p className="text-gray-800">{selectedOrder.location}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">联系人</label>
                <p className="text-gray-800">{selectedOrder.contact_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">联系电话</label>
                <p className="text-gray-800">{selectedOrder.contact_phone}</p>
              </div>
            </div>
          </div>

          {technician && (
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <User className="h-5 w-5 text-blue-600" />
                维修师傅信息
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">姓名</label>
                  <p className="text-gray-800 font-medium">{technician.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">联系电话</label>
                  <p className="text-gray-800 flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {technician.phone}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">评分</label>
                  <p className="text-gray-800">⭐ {technician.rating}</p>
                </div>
              </div>
              {selectedOrder.estimated_arrival && (
                <div className="mt-3 pt-3 border-t border-blue-200">
                  <label className="text-sm font-medium text-gray-600">预计到达时间</label>
                  <p className="text-blue-600 font-medium">
                    {new Date(selectedOrder.estimated_arrival).toLocaleString('zh-CN')}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 mb-3">进度跟踪</h3>
            <div className="space-y-3">
              {progressUpdates.map((update, index) => (
                <div key={update.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      index === progressUpdates.length - 1 ? 'bg-orange-600' : 'bg-gray-300'
                    }`}>
                      {index === progressUpdates.length - 1 ? (
                        <Clock className="h-5 w-5 text-white" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-white" />
                      )}
                    </div>
                    {index < progressUpdates.length - 1 && (
                      <div className="w-0.5 h-12 bg-gray-300 my-1"></div>
                    )}
                  </div>
                  <div className="flex-1 pb-4">
                    <p className="text-gray-800 font-medium">{update.message}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      {new Date(update.created_at).toLocaleString('zh-CN')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedOrder.status === 'completed' && repairItems.length > 0 && (
            <div className="border-t pt-6">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-orange-600" />
                维修清单
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">项目名称</th>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">类型</th>
                      <th className="px-4 py-2 text-right text-sm font-medium text-gray-600">数量</th>
                      <th className="px-4 py-2 text-right text-sm font-medium text-gray-600">单价</th>
                      <th className="px-4 py-2 text-right text-sm font-medium text-gray-600">小计</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {repairItems.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-sm text-gray-800">{item.item_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {item.item_type === 'labor' ? '人工' : '零件'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 text-right">¥{item.unit_price}</td>
                        <td className="px-4 py-3 text-sm text-gray-800 font-medium text-right">
                          ¥{item.total_price}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan={4} className="px-4 py-3 text-right text-sm font-medium text-gray-800">
                        总计
                      </td>
                      <td className="px-4 py-3 text-right text-lg font-bold text-orange-600">
                        ¥{selectedOrder.total_cost}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {selectedOrder.payment_status === 'pending' && (
                <div className="mt-6 flex gap-3">
                  <button className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    在线支付
                  </button>
                  <button className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
                    <Package className="h-5 w-5" />
                    扫码支付
                  </button>
                </div>
              )}

              {selectedOrder.payment_status === 'paid' && (
                <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="text-green-800 font-medium">已支付</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
