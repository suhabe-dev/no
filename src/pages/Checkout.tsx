import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Loader, ShoppingBag, MapPin, Phone, User, FileText, ArrowLeft } from 'lucide-react';

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string;
    specifications: string;
    unit: string;
    stock_quantity: number;
  };
}

interface FormData {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  notes: string;
}

export function Checkout() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormData>({
    recipientName: '',
    recipientPhone: '',
    shippingAddress: '',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      fetchCartItems();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchCartItems = async () => {
    try {
      const { data, error } = await supabase
        .from('shopping_cart')
        .select(`
          id,
          quantity,
          product:agricultural_supplies(
            id, name, price, image_url, specifications, unit, stock_quantity
          )
        `)
        .eq('user_id', user!.id);

      if (error) throw error;
      setCartItems((data || []) as unknown as CartItem[]);
    } catch (error) {
      console.error('Error fetching cart items:', error);
      toast.error('加载购物车失败');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const calculateTotal = () =>
    cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleSubmit = async () => {
    if (!user) {
      toast.warning('请先登录');
      return;
    }

    // 前端校验（数据库函数内还有一层校验）
    if (!form.recipientName.trim()) {
      toast.warning('请填写收货人姓名');
      return;
    }
    if (!form.recipientPhone.trim()) {
      toast.warning('请填写收货人电话');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(form.recipientPhone.trim())) {
      toast.warning('请输入有效的手机号码');
      return;
    }
    if (!form.shippingAddress.trim()) {
      toast.warning('请填写收货地址');
      return;
    }
    if (cartItems.length === 0) {
      toast.warning('购物车是空的');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('checkout_from_cart', {
        p_recipient_name: form.recipientName.trim(),
        p_recipient_phone: form.recipientPhone.trim(),
        p_shipping_address: form.shippingAddress.trim(),
        p_notes: form.notes.trim() || null,
        p_payment_method: 'cod',
      });

      if (error) throw error;

      toast.success('下单成功！请在「我的订单」查看进度');
      navigate('/orders', { state: { newOrderId: data } });
    } catch (error: unknown) {
      // 数据库函数抛出的中文异常会原样返回，直接展示给用户
      const message = getErrorMessage(error);
      toast.error('下单失败：' + message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-4">请先登录后再结算</p>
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

  if (cartItems.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <ShoppingBag className="h-20 w-20 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-400 text-lg mb-4">购物车是空的，无法结算</p>
        <button
          onClick={() => navigate('/supplies')}
          className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
        >
          去选购农资
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-8 text-white">
        <button
          onClick={() => navigate('/cart')}
          className="flex items-center gap-1 text-green-100 hover:text-white text-sm mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回购物车
        </button>
        <h1 className="text-4xl font-bold mb-3">确认订单</h1>
        <p className="text-green-50 text-lg">请填写收货信息，核对商品后提交</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* 收货信息 */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-green-600" /> 收货信息
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                    <User className="h-4 w-4" /> 收货人姓名 <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={form.recipientName}
                    onChange={(e) => updateField('recipientName', e.target.value)}
                    placeholder="请输入收货人姓名"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                    <Phone className="h-4 w-4" /> 收货人电话 <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="tel"
                    value={form.recipientPhone}
                    onChange={(e) => updateField('recipientPhone', e.target.value)}
                    placeholder="请输入11位手机号"
                    maxLength={11}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> 收货地址 <span className="text-red-500">*</span>
                </span>
                <textarea
                  value={form.shippingAddress}
                  onChange={(e) => updateField('shippingAddress', e.target.value)}
                  placeholder="请输入详细收货地址（省/市/县/乡镇/门牌号）"
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <FileText className="h-4 w-4" /> 订单备注（选填）
                </span>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="如：送货时间、联系方式等特殊要求"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </label>
            </div>
          </div>

          {/* 商品清单 */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-5">商品清单</h2>
            <div className="space-y-4">
              {cartItems.map((item) => (
                <div key={item.id} className="flex gap-4 items-center border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    {item.product.image_url ? (
                      <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="h-7 w-7 text-gray-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{item.product.name}</h3>
                    <p className="text-sm text-gray-500">{item.product.specifications}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">¥{(item.product.price * item.quantity).toFixed(2)}</p>
                    <p className="text-sm text-gray-500">¥{item.product.price} × {item.quantity} {item.product.unit}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 订单摘要 */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-md p-6 sticky top-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">订单摘要</h2>
            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-gray-600">
                <span>商品种类</span>
                <span>{cartItems.length} 种</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>商品件数</span>
                <span>{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>配送费</span>
                <span className="text-green-600">免运费</span>
              </div>
            </div>
            <div className="border-t pt-3 mb-5">
              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-900">应付总额</span>
                <span className="text-2xl font-bold text-green-600">¥{calculateTotal().toFixed(2)}</span>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 mb-5 text-sm text-gray-600">
              <p className="font-medium text-gray-700 mb-1">支付方式</p>
              <p>货到付款（收货时支付）</p>
              <p className="text-xs text-gray-400 mt-1">在线支付功能即将开放</p>
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {submitting ? (
                <><Loader className="h-5 w-5 animate-spin" /> 正在提交...</>
              ) : (
                '提交订单'
              )}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              提交即表示同意平台服务条款，库存将在下单时锁定
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
