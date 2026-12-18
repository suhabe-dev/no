import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import { TrendingUp, TrendingDown, Minus, BookOpen, Video, Radio, Eye, Plus, X, Package, Edit, Trash2 } from 'lucide-react';

interface MarketDemand {
  id: string;
  product_category: string;
  demand_level: string;
  price_trend: string;
  suggested_price: number;
  notes: string;
}

interface TrainingContent {
  id: string;
  title: string;
  type: string;
  category: string;
  content: string;
  thumbnail_url: string;
  video_url: string;
  live_url: string;
  live_time: string;
  author: string;
  views: number;
}

interface Product {
  id: string;
  name: string;
  category: string;
  image_url: string;
  origin: string;
  price: number;
  unit: string;
  min_order: number;
  stock: number;
  cooperative_id: string;
  tags: string[];
  shipping_method: string;
  description: string;
  transaction_mode: string;
  is_featured: boolean;
}

interface Cooperative {
  id: string;
  name: string;
  contact_person: string;
  contact_phone: string;
}

export function FarmerDashboard() {
  const toast = useToast();
  const [marketDemands, setMarketDemands] = useState<MarketDemand[]>([]);
  const [trainingContent, setTrainingContent] = useState<TrainingContent[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cooperatives, setCooperatives] = useState<Cooperative[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showProductForm, setShowProductForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: '蔬菜',
    image_url: '',
    origin: '',
    price: '',
    unit: 'kg',
    min_order: '',
    stock: '',
    cooperative_id: '',
    tags: [] as string[],
    shipping_method: '标准物流',
    description: '',
    transaction_mode: 'direct',
  });

  const categories = ['all', 'marketing', 'technology', 'quality'];
  const categoryLabels: { [key: string]: string } = {
    all: '全部',
    marketing: '营销推广',
    technology: '种植技术',
    quality: '质量管理',
  };

  const productCategories = ['蔬菜', '水果', '粮油', '茶叶', '畜牧'];
  const transactionModes = [
    { id: 'direct', label: '直接采购' },
    { id: 'bulk', label: '批量订购' },
    { id: 'subscription', label: '订阅配送' },
  ];
  const shippingMethods = ['标准物流', '冷链物流直达', '快递配送', '自提'];
  const availableTags = ['产地直供', '有机认证', '当日采摘', '绿色认证', '限时供应', '品牌保证'];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [demandsResponse, trainingResponse, productsResponse, cooperativesResponse] = await Promise.all([
        supabase.from('market_demands').select('*').order('created_at', { ascending: false }),
        supabase.from('training_content').select('*').order('views', { ascending: false }),
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('farmer_cooperatives').select('id, name, contact_person, contact_phone'),
      ]);

      if (demandsResponse.data) setMarketDemands(demandsResponse.data);
      if (trainingResponse.data) setTrainingContent(trainingResponse.data);
      if (productsResponse.data) setProducts(productsResponse.data);
      if (cooperativesResponse.data) setCooperatives(cooperativesResponse.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTagToggle = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.origin || !formData.price || !formData.stock || !formData.min_order || !formData.cooperative_id) {
      toast.warning('请填写所有必填项');
      return;
    }

    try {
      const { error } = await supabase.from('products').insert({
        name: formData.name,
        category: formData.category,
        image_url: formData.image_url,
        origin: formData.origin,
        price: parseFloat(formData.price),
        unit: formData.unit,
        min_order: parseFloat(formData.min_order),
        stock: parseFloat(formData.stock),
        cooperative_id: formData.cooperative_id,
        tags: formData.tags,
        shipping_method: formData.shipping_method,
        description: formData.description,
        transaction_mode: formData.transaction_mode,
        is_featured: false,
      });

      if (error) throw error;

      toast.success('产品发布成功！');
      setShowProductForm(false);
      setFormData({
        name: '',
        category: '蔬菜',
        image_url: '',
        origin: '',
        price: '',
        unit: 'kg',
        min_order: '',
        stock: '',
        cooperative_id: '',
        tags: [],
        shipping_method: '标准物流',
        description: '',
        transaction_mode: 'direct',
      });
      fetchData();
    } catch (error: unknown) {
      toast.error('发布失败：' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!(await toast.confirm('确定要删除这个产品吗？'))) return;

    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      toast.success('删除成功！');
      fetchData();
    } catch (error: unknown) {
      toast.error('删除失败：' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const getDemandLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800',
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  const getDemandLevelLabel = (level: string) => {
    const labels: { [key: string]: string } = {
      high: '需求旺盛',
      medium: '需求平稳',
      low: '需求较低',
    };
    return labels[level] || level;
  };

  const getPriceTrendIcon = (trend: string) => {
    if (trend === 'rising') return <TrendingUp className="h-5 w-5 text-red-600" />;
    if (trend === 'falling') return <TrendingDown className="h-5 w-5 text-green-600" />;
    return <Minus className="h-5 w-5 text-gray-600" />;
  };

  const getPriceTrendLabel = (trend: string) => {
    const labels: { [key: string]: string } = {
      rising: '上涨',
      stable: '稳定',
      falling: '下跌',
    };
    return labels[trend] || trend;
  };

  const getTypeIcon = (type: string) => {
    if (type === 'article') return <BookOpen className="h-5 w-5" />;
    if (type === 'video') return <Video className="h-5 w-5" />;
    if (type === 'live') return <Radio className="h-5 w-5" />;
    return <BookOpen className="h-5 w-5" />;
  };

  const getTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      article: '图文教程',
      video: '视频教程',
      live: '直播课程',
    };
    return labels[type] || type;
  };

  const filteredTraining = selectedCategory === 'all'
    ? trainingContent
    : trainingContent.filter(t => t.category === selectedCategory);

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">我的产品</h2>
          <button
            onClick={() => setShowProductForm(true)}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="h-5 w-5" />
            发布产品
          </button>
        </div>

        {products.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-4">您还没有发布产品</p>
            <button
              onClick={() => setShowProductForm(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              立即发布
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="relative h-40 bg-gray-100">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-400 to-teal-500">
                      <Package className="h-16 w-16 text-white opacity-50" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-bold text-gray-800 mb-2">{product.name}</h3>
                  <div className="space-y-1 text-sm mb-3">
                    <p className="text-gray-600">分类：{product.category}</p>
                    <p className="text-gray-600">产地：{product.origin}</p>
                    <p className="text-orange-600 font-bold text-lg">
                      ¥{product.price}/{product.unit}
                    </p>
                    <p className="text-gray-600">库存：{product.stock} {product.unit}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="flex-1 flex items-center justify-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-sm py-2 rounded transition-colors">
                      <Edit className="h-4 w-4" />
                      编辑
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="flex-1 flex items-center justify-center gap-1 bg-red-600 hover:bg-red-700 text-white text-sm py-2 rounded transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                      删除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">近期市场热门需求</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {marketDemands.map((demand) => (
            <div
              key={demand.id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-bold text-gray-800">{demand.product_category}</h3>
                <span className={`text-xs px-3 py-1 rounded-full font-medium ${getDemandLevelColor(demand.demand_level)}`}>
                  {getDemandLevelLabel(demand.demand_level)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">价格趋势</p>
                  <div className="flex items-center gap-2">
                    {getPriceTrendIcon(demand.price_trend)}
                    <span className="font-medium text-gray-800">
                      {getPriceTrendLabel(demand.price_trend)}
                    </span>
                  </div>
                </div>
                {demand.suggested_price && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">建议售价</p>
                    <p className="font-bold text-orange-600 text-lg">
                      ¥{demand.suggested_price}
                    </p>
                  </div>
                )}
              </div>

              {demand.notes && (
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-sm text-gray-700">{demand.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">销售服务与培训</h2>
          <div className="flex gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {categoryLabels[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTraining.map((training) => (
            <div
              key={training.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
            >
              <div className="relative h-48 bg-gray-100">
                {training.thumbnail_url ? (
                  <img
                    src={training.thumbnail_url}
                    alt={training.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-400 to-teal-500">
                    {getTypeIcon(training.type)}
                  </div>
                )}
                <div className="absolute top-2 left-2">
                  <span className="bg-white bg-opacity-90 text-gray-800 text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1">
                    {getTypeIcon(training.type)}
                    {getTypeLabel(training.type)}
                  </span>
                </div>
                {training.type === 'live' && training.live_time && (
                  <div className="absolute bottom-2 left-2 right-2">
                    <div className="bg-red-600 text-white text-xs px-3 py-1 rounded-full text-center">
                      直播时间：{new Date(training.live_time).toLocaleString('zh-CN')}
                    </div>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2">
                  {training.title}
                </h3>
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                  {training.content}
                </p>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">讲师：{training.author}</span>
                  <span className="flex items-center text-gray-500">
                    <Eye className="h-4 w-4 mr-1" />
                    {training.views}
                  </span>
                </div>
                <button className="w-full mt-4 bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 rounded-lg transition-colors">
                  {training.type === 'live' ? '预约直播' : '立即学习'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showProductForm && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowProductForm(false)}
        >
          <div
            className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">发布产品</h2>
              <button
                onClick={() => setShowProductForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    产品名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="例如：有机西红柿"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    产品分类 <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    {productCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    产地 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="例如：山东寿光"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    合作社 <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.cooperative_id}
                    onChange={(e) => setFormData({ ...formData, cooperative_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="">请选择合作社</option>
                    {cooperatives.map((coop) => (
                      <option key={coop.id} value={coop.id}>{coop.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    价格 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="单价"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    单位 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="kg/个/箱"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    起订量 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formData.min_order}
                    onChange={(e) => setFormData({ ...formData, min_order: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="最小起订量"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    库存 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="可售库存"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    运输方式
                  </label>
                  <select
                    value={formData.shipping_method}
                    onChange={(e) => setFormData({ ...formData, shipping_method: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    {shippingMethods.map((method) => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    交易模式
                  </label>
                  <select
                    value={formData.transaction_mode}
                    onChange={(e) => setFormData({ ...formData, transaction_mode: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    {transactionModes.map((mode) => (
                      <option key={mode.id} value={mode.id}>{mode.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  产品图片URL
                </label>
                <input
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="https://example.com/image.jpg"
                />
                <p className="text-xs text-gray-500 mt-1">推荐使用 Pexels 等免费图片网站的图片链接</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  产品标签
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1 rounded-full text-sm transition-colors ${
                        formData.tags.includes(tag)
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  产品描述
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="详细描述您的产品特点、种植方式、品质保证等..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 rounded-lg transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-3 rounded-lg transition-colors"
                >
                  发布产品
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
