import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Loader, Trash2, Plus, Minus, ShoppingBag, Award, TrendingUp, TrendingDown, DollarSign, FileText, Tractor, Sprout, Leaf } from 'lucide-react';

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

interface CreditScore {
  score: number;
  updated_at: string;
}

interface CreditHistory {
  id: string;
  score_change: number;
  previous_score: number;
  new_score: number;
  reason: string;
  created_at: string;
}

interface FinancialService {
  id: string;
  service_type: string;
  amount: number;
  status: string;
  created_at: string;
}

export function MyCenter() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'cart' | 'credit' | 'financial'>('cart');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [creditScore, setCreditScore] = useState<CreditScore | null>(null);
  const [creditHistory, setCreditHistory] = useState<CreditHistory[]>([]);
  const [financialServices, setFinancialServices] = useState<FinancialService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [user, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'cart') {
        await fetchCartItems();
      } else if (activeTab === 'credit') {
        await fetchCreditData();
      } else if (activeTab === 'financial') {
        await fetchFinancialServices();
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCartItems = async () => {
    try {
      const { data, error } = await supabase
        .from('shopping_cart')
        .select(`
          id,
          quantity,
          product:agricultural_supplies(
            id,
            name,
            price,
            image_url,
            specifications,
            unit,
            stock_quantity
          )
        `)
        .eq('user_id', user!.id);

      if (error) throw error;

      const formattedData = (data || []).map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        product: Array.isArray(item.product) ? item.product[0] : item.product
      }));

      setCartItems(formattedData);
    } catch (error) {
      console.error('Error fetching cart items:', error);
    }
  };

  const fetchCreditData = async () => {
    try {
      const [scoreResult, historyResult] = await Promise.all([
        supabase
          .from('user_credit_scores')
          .select('score, updated_at')
          .eq('user_id', user!.id)
          .maybeSingle(),
        supabase
          .from('credit_score_history')
          .select('*')
          .eq('user_id', user!.id)
          .order('created_at', { ascending: false })
          .limit(20)
      ]);

      if (scoreResult.data) {
        setCreditScore(scoreResult.data);
      } else {
        const { data: newScore, error: insertError } = await supabase
          .from('user_credit_scores')
          .insert({ user_id: user!.id, score: 600 })
          .select('score, updated_at')
          .single();

        if (!insertError && newScore) {
          setCreditScore(newScore);
        }
      }

      if (historyResult.data) {
        setCreditHistory(historyResult.data);
      }
    } catch (error) {
      console.error('Error fetching credit data:', error);
    }
  };

  const fetchFinancialServices = async () => {
    try {
      const { data, error } = await supabase
        .from('financial_services')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFinancialServices(data || []);
    } catch (error) {
      console.error('Error fetching financial services:', error);
    }
  };

  const updateQuantity = async (cartId: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    try {
      const { error } = await supabase
        .from('shopping_cart')
        .update({ quantity: newQuantity })
        .eq('id', cartId);

      if (error) throw error;
      fetchCartItems();
    } catch (error) {
      console.error('Error updating quantity:', error);
      alert('更新数量失败');
    }
  };

  const removeItem = async (cartId: string) => {
    try {
      const { error } = await supabase
        .from('shopping_cart')
        .delete()
        .eq('id', cartId);

      if (error) throw error;
      fetchCartItems();
    } catch (error) {
      console.error('Error removing item:', error);
      alert('删除失败');
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  };

  const getScoreLevel = (score: number) => {
    if (score >= 900) return { label: '极佳', color: 'text-green-600', bgColor: 'bg-green-50' };
    if (score >= 800) return { label: '优秀', color: 'text-blue-600', bgColor: 'bg-blue-50' };
    if (score >= 700) return { label: '良好', color: 'text-teal-600', bgColor: 'bg-teal-50' };
    if (score >= 600) return { label: '中等', color: 'text-yellow-600', bgColor: 'bg-yellow-50' };
    return { label: '较低', color: 'text-red-600', bgColor: 'bg-red-50' };
  };

  const serviceTypeLabels: Record<string, { label: string; icon: any }> = {
    receivable_factoring: { label: '应收租金保理', icon: FileText },
    equipment_leasing: { label: '农机融资租赁', icon: Tractor },
    order_financing: { label: '订单农业预付款融资', icon: Sprout },
    carbon_credit: { label: '碳积分金融化', icon: Leaf },
  };

  const statusLabels: Record<string, string> = {
    pending: '待审核',
    approved: '已批准',
    rejected: '已拒绝',
    completed: '已完成',
    cancelled: '已取消',
  };

  if (!user) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-2">请先登录查看个人中心</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-3">我的</h1>
        <p className="text-blue-50 text-lg">个人中心</p>
      </div>

      <div className="bg-white rounded-xl shadow-md">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('cart')}
            className={`flex-1 py-4 px-6 font-semibold transition-colors ${
              activeTab === 'cart'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            我的购物车
          </button>
          <button
            onClick={() => setActiveTab('credit')}
            className={`flex-1 py-4 px-6 font-semibold transition-colors ${
              activeTab === 'credit'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            我的农租分
          </button>
          <button
            onClick={() => setActiveTab('financial')}
            className={`flex-1 py-4 px-6 font-semibold transition-colors ${
              activeTab === 'financial'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            我的金融服务
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
            <>
              {activeTab === 'cart' && (
                <div>
                  {cartItems.length === 0 ? (
                    <div className="text-center py-16">
                      <ShoppingBag className="h-20 w-20 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-400 text-lg mb-2">购物车是空的</p>
                      <p className="text-gray-500 text-sm">快去选购您需要的农资产品吧</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 space-y-4">
                        {cartItems.map((item) => (
                          <div
                            key={item.id}
                            className="bg-white rounded-xl shadow-md p-5 flex gap-4 border border-gray-100"
                          >
                            <div className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                              {item.product.image_url ? (
                                <img
                                  src={item.product.image_url}
                                  alt={item.product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <ShoppingBag className="h-10 w-10 text-gray-300" />
                                </div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                {item.product.name}
                              </h3>
                              <p className="text-sm text-gray-500 mb-2">
                                规格：{item.product.specifications}
                              </p>
                              <p className="text-lg font-bold text-green-600">
                                ¥{item.product.price} / {item.product.unit}
                              </p>
                            </div>

                            <div className="flex flex-col items-end justify-between">
                              <button
                                onClick={() => removeItem(item.id)}
                                className="text-red-500 hover:text-red-700 transition-colors"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>

                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  className="w-8 h-8 rounded-md border border-gray-300 hover:bg-gray-100 flex items-center justify-center transition-colors"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-12 text-center font-medium">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  className="w-8 h-8 rounded-md border border-gray-300 hover:bg-gray-100 flex items-center justify-center transition-colors"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="lg:col-span-1">
                        <div className="bg-white rounded-xl shadow-md p-6 sticky top-4 border border-gray-100">
                          <h2 className="text-xl font-bold text-gray-900 mb-4">订单摘要</h2>

                          <div className="space-y-3 mb-6">
                            <div className="flex justify-between text-gray-600">
                              <span>商品数量</span>
                              <span>{cartItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                              <span>商品总价</span>
                              <span>¥{calculateTotal().toFixed(2)}</span>
                            </div>
                            <div className="border-t pt-3 flex justify-between text-lg font-bold text-gray-900">
                              <span>合计</span>
                              <span className="text-green-600">¥{calculateTotal().toFixed(2)}</span>
                            </div>
                          </div>

                          <button
                            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-md hover:shadow-lg"
                          >
                            去结算
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'credit' && (
                <div className="space-y-6">
                  {!creditScore ? (
                    <div className="text-center py-16 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border border-blue-100">
                      <Award className="h-20 w-20 text-blue-300 mx-auto mb-4" />
                      <p className="text-gray-400 text-lg mb-2">正在初始化您的农租分</p>
                      <p className="text-gray-500 text-sm">初始分数：600分</p>
                    </div>
                  ) : (
                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-8 border border-blue-100">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h2 className="text-2xl font-bold text-gray-900 mb-2">当前农租分</h2>
                          <p className="text-gray-600 text-sm">
                            更新于 {new Date(creditScore.updated_at).toLocaleString('zh-CN')}
                          </p>
                        </div>
                        <Award className="h-12 w-12 text-blue-600" />
                      </div>

                      <div className="flex items-end gap-4">
                        <div className="text-6xl font-bold text-blue-600">
                          {creditScore.score}
                        </div>
                        <div className="mb-2">
                          <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getScoreLevel(creditScore.score).bgColor} ${getScoreLevel(creditScore.score).color}`}>
                            {getScoreLevel(creditScore.score).label}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 pt-6 border-t border-blue-200">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold text-gray-900">600</div>
                            <div className="text-xs text-gray-600 mt-1">初始分数</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-green-600">
                              +{Math.max(0, creditScore.score - 600)}
                            </div>
                            <div className="text-xs text-gray-600 mt-1">累计增加</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">1000</div>
                            <div className="text-xs text-gray-600 mt-1">满分</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-600">
                              {creditHistory.length}
                            </div>
                            <div className="text-xs text-gray-600 mt-1">变动记录</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {creditScore && (
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4">变动记录</h3>
                    {creditHistory.length === 0 ? (
                      <div className="text-center py-12 bg-gray-50 rounded-xl">
                        <p className="text-gray-400">暂无变动记录</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {creditHistory.map((record) => (
                          <div
                            key={record.id}
                            className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3 flex-1">
                                <div className={`mt-1 ${record.score_change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {record.score_change > 0 ? (
                                    <TrendingUp className="h-5 w-5" />
                                  ) : (
                                    <TrendingDown className="h-5 w-5" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-gray-900">
                                      {record.reason}
                                    </span>
                                    <span className={`font-bold ${record.score_change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                      {record.score_change > 0 ? '+' : ''}{record.score_change}
                                    </span>
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {record.previous_score} → {record.new_score}
                                  </div>
                                  <div className="text-xs text-gray-400 mt-1">
                                    {new Date(record.created_at).toLocaleString('zh-CN')}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  )}
                </div>
              )}

              {activeTab === 'financial' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Object.entries(serviceTypeLabels).map(([type, { label, icon: Icon }]) => (
                      <div
                        key={type}
                        className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-100 hover:shadow-lg transition-shadow cursor-pointer"
                      >
                        <Icon className="h-10 w-10 text-blue-600 mb-3" />
                        <h3 className="font-bold text-gray-900 mb-2">{label}</h3>
                        <p className="text-sm text-gray-600">点击申请服务</p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4">申请记录</h3>
                    {financialServices.length === 0 ? (
                      <div className="text-center py-12 bg-gray-50 rounded-xl">
                        <DollarSign className="h-16 w-16 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-400">暂无申请记录</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {financialServices.map((service) => {
                          const ServiceIcon = serviceTypeLabels[service.service_type].icon;
                          return (
                            <div
                              key={service.id}
                              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex items-start gap-4 flex-1">
                                  <div className="bg-blue-50 p-3 rounded-lg">
                                    <ServiceIcon className="h-6 w-6 text-blue-600" />
                                  </div>
                                  <div className="flex-1">
                                    <h4 className="font-bold text-gray-900 mb-1">
                                      {serviceTypeLabels[service.service_type].label}
                                    </h4>
                                    <div className="text-sm text-gray-600 mb-2">
                                      申请金额：<span className="font-semibold text-gray-900">¥{service.amount.toLocaleString()}</span>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      申请时间：{new Date(service.created_at).toLocaleString('zh-CN')}
                                    </div>
                                  </div>
                                </div>
                                <div>
                                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                                    service.status === 'approved' ? 'bg-green-100 text-green-700' :
                                    service.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                    service.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                                    'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {statusLabels[service.status]}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
