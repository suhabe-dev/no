import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Loader, ShoppingCart, Calendar, MapPin, DollarSign, Package, MessageCircle, X, Send } from 'lucide-react';

interface PurchaseOrder {
  id: string;
  buyer_id: string;
  product_name: string;
  product_category: string;
  quantity: number;
  unit: string;
  target_price: number;
  max_price: number;
  quality_requirements: string;
  delivery_location: string;
  delivery_deadline: string;
  purchase_date: string;
  description: string;
  contact_name: string;
  contact_phone: string;
  status: string;
  created_at: string;
}

interface OrderIntention {
  id: string;
  purchase_order_id: string;
  farmer_id: string;
  status: string;
  introduction: string;
  land_info: string;
  advantages: string;
  proposed_price: number;
}

interface Message {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

interface PurchaseOrdersListProps {
  onClose: () => void;
}

export function PurchaseOrdersList({ onClose }: PurchaseOrdersListProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [showIntentionForm, setShowIntentionForm] = useState(false);
  const [showConversation, setShowConversation] = useState(false);
  const [currentIntention, setCurrentIntention] = useState<OrderIntention | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [intentionData, setIntentionData] = useState({
    introduction: '',
    land_info: '',
    advantages: '',
    proposed_price: '',
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (currentIntention) {
      fetchMessages();
      const subscription = subscribeToMessages();
      return () => {
        subscription.unsubscribe();
      };
    }
  }, [currentIntention]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleIntentionSubmit = async () => {
    if (!user || !selectedOrder) return;

    if (!intentionData.introduction || !intentionData.proposed_price) {
      alert('请填写自我介绍和报价');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('order_intentions')
        .insert({
          purchase_order_id: selectedOrder.id,
          farmer_id: user.id,
          introduction: intentionData.introduction,
          land_info: intentionData.land_info,
          advantages: intentionData.advantages,
          proposed_price: parseFloat(intentionData.proposed_price),
          status: 'interested',
        })
        .select()
        .single();

      if (error) throw error;

      alert('意向接单成功！您可以开始与采购方沟通了。');
      setCurrentIntention(data);
      setShowIntentionForm(false);
      setShowConversation(true);
    } catch (error: any) {
      if (error.code === '23505') {
        alert('您已经对该订单表达过意向了');
        checkExistingIntention();
      } else {
        console.error('Error submitting intention:', error);
        alert('提交失败，请重试');
      }
    }
  };

  const checkExistingIntention = async () => {
    if (!user || !selectedOrder) return;

    try {
      const { data, error } = await supabase
        .from('order_intentions')
        .select('*')
        .eq('purchase_order_id', selectedOrder.id)
        .eq('farmer_id', user.id)
        .single();

      if (data) {
        setCurrentIntention(data);
        setShowConversation(true);
      }
    } catch (error) {
      console.error('Error checking intention:', error);
    }
  };

  const fetchMessages = async () => {
    if (!currentIntention) return;

    try {
      const { data, error } = await supabase
        .from('order_messages')
        .select('*')
        .eq('order_intention_id', currentIntention.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const subscribeToMessages = () => {
    return supabase
      .channel(`order_messages:${currentIntention?.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'order_messages',
          filter: `order_intention_id=eq.${currentIntention?.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();
  };

  const handleSendMessage = async () => {
    if (!user || !currentIntention || !newMessage.trim()) return;

    try {
      const { error } = await supabase.from('order_messages').insert({
        order_intention_id: currentIntention.id,
        sender_id: user.id,
        message: newMessage.trim(),
      });

      if (error) throw error;
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('发送失败，请重试');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8">
          <Loader className="h-8 w-8 animate-spin text-green-600 mx-auto" />
        </div>
      </div>
    );
  }

  if (showConversation && currentIntention && selectedOrder) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-6 flex justify-between items-center rounded-t-2xl">
            <div>
              <h2 className="text-2xl font-bold text-white">{selectedOrder.product_name}</h2>
              <p className="text-green-50 text-sm mt-1">与 {selectedOrder.contact_name} 的对话</p>
            </div>
            <button
              onClick={() => {
                setShowConversation(false);
                setCurrentIntention(null);
                setMessages([]);
              }}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
            {messages.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>还没有消息，开始对话吧</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                      msg.sender_id === user?.id
                        ? 'bg-green-600 text-white'
                        : 'bg-white text-gray-800 shadow-md'
                    }`}
                  >
                    <p className="text-sm break-words">{msg.message}</p>
                    <p
                      className={`text-xs mt-1 ${
                        msg.sender_id === user?.id ? 'text-green-100' : 'text-gray-500'
                      }`}
                    >
                      {new Date(msg.created_at).toLocaleString('zh-CN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-white border-t">
            <div className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="输入消息..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <button
                onClick={handleSendMessage}
                disabled={!newMessage.trim()}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send className="h-5 w-5" />
                发送
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showIntentionForm && selectedOrder) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-gradient-to-r from-green-600 to-emerald-600 p-6 flex justify-between items-center">
            <h2 className="text-2xl font-bold text-white">意向接单</h2>
            <button
              onClick={() => setShowIntentionForm(false)}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-5 border border-green-100">
              <h3 className="font-bold text-gray-900 text-lg mb-3">{selectedOrder.product_name}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">需求数量：</span>
                  <span className="font-medium text-gray-900">
                    {selectedOrder.quantity} {selectedOrder.unit}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">目标价格：</span>
                  <span className="font-medium text-green-600">
                    ¥{selectedOrder.target_price} / {selectedOrder.unit}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">交货地点：</span>
                  <span className="font-medium text-gray-900">{selectedOrder.delivery_location}</span>
                </div>
                <div>
                  <span className="text-gray-600">交货期限：</span>
                  <span className="font-medium text-gray-900">
                    {new Date(selectedOrder.delivery_deadline).toLocaleDateString('zh-CN')}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                自我介绍 <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                value={intentionData.introduction}
                onChange={(e) => setIntentionData({ ...intentionData, introduction: e.target.value })}
                placeholder="介绍您的种植经验、供货能力等..."
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                土地情况
              </label>
              <textarea
                value={intentionData.land_info}
                onChange={(e) => setIntentionData({ ...intentionData, land_info: e.target.value })}
                placeholder="介绍您的土地面积、土壤情况、灌溉条件等..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                优势介绍
              </label>
              <textarea
                value={intentionData.advantages}
                onChange={(e) => setIntentionData({ ...intentionData, advantages: e.target.value })}
                placeholder="介绍您的产品优势、认证情况、历史供货记录等..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                您的报价（元/{selectedOrder.unit}）<span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={intentionData.proposed_price}
                onChange={(e) => setIntentionData({ ...intentionData, proposed_price: e.target.value })}
                placeholder={`目标价格：${selectedOrder.target_price} 元`}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                采购方目标价格：¥{selectedOrder.target_price}，最高价格：¥{selectedOrder.max_price}
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => setShowIntentionForm(false)}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
              >
                取消
              </button>
              <button
                onClick={handleIntentionSubmit}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-colors font-semibold"
              >
                提交意向
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-green-600 to-emerald-600 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">采购订单大厅</h2>
            <p className="text-green-50 text-sm mt-1">选择合适的订单，展示您的优势</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingCart className="h-20 w-20 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">暂无采购订单</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all border border-gray-100 p-6"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-1">{order.product_name}</h3>
                      <span className="inline-block px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                        {order.product_category}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        ¥{order.target_price}
                      </div>
                      <div className="text-xs text-gray-500">目标价 / {order.unit}</div>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Package className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">需求：</span>
                      <span className="font-medium text-gray-900">
                        {order.quantity} {order.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">交货地：</span>
                      <span className="font-medium text-gray-900">{order.delivery_location}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">采购日期：</span>
                      <span className="font-medium text-gray-900">
                        {new Date(order.purchase_date).toLocaleDateString('zh-CN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">最高价：</span>
                      <span className="font-medium text-orange-600">
                        ¥{order.max_price} / {order.unit}
                      </span>
                    </div>
                  </div>

                  {order.quality_requirements && (
                    <div className="bg-gray-50 rounded-lg p-3 mb-4">
                      <p className="text-xs font-medium text-gray-500 mb-1">质量要求</p>
                      <p className="text-sm text-gray-700">{order.quality_requirements}</p>
                    </div>
                  )}

                  {order.description && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 line-clamp-2">{order.description}</p>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setSelectedOrder(order);
                      checkExistingIntention();
                      setShowIntentionForm(true);
                    }}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-md hover:shadow-lg"
                  >
                    意向接单
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
