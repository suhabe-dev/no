import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { SearchInput } from '../components/SearchInput';
import { FavoriteButton } from '../components/FavoriteButton';
import { ExternalLink, Loader, ShoppingCart, ShoppingBag, Star, Check, Search } from 'lucide-react';

interface Supply {
  id: string;
  category: string;
  name: string;
  description: string;
  specifications: string;
  price: number;
  supplier: string;
  supplier_contact: string;
  image_url: string;
  purchase_link: string;
  usage_instructions: string;
  brand: string;
  selling_points: string[];
  stock_quantity: number;
  unit: string;
  rating: number;
  review_count: number;
}

interface Review {
  id: string;
  rating: number;
  content: string | null;
  created_at: string;
  user: { full_name: string } | null;
}

export function AgriculturalSupplies() {
  const { user } = useAuth();
  const toast = useToast();
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [filteredSupplies, setFilteredSupplies] = useState<Supply[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Supply | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const categories = [
    { id: 'all', label: '全部产品' },
    { id: 'seeds', label: '种子' },
    { id: 'fertilizer', label: '化肥' },
    { id: 'pesticide', label: '农药' },
    { id: 'tools', label: '小型农具' },
  ];

  useEffect(() => {
    fetchSupplies();
  }, []);

  useEffect(() => {
    const keyword = searchTerm.trim().toLowerCase();
    setFilteredSupplies(
      supplies.filter((s) => {
        const matchCategory = selectedCategory === 'all' || s.category === selectedCategory;
        if (!matchCategory) return false;
        if (!keyword) return true;

        // 在名称/描述/规格/品牌/供应商/卖点中模糊匹配
        const haystack = [
          s.name, s.description, s.specifications, s.brand,
          s.supplier, ...(s.selling_points || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(keyword);
      })
    );
  }, [selectedCategory, supplies, searchTerm]);

  const fetchSupplies = async () => {
    try {
      const { data, error } = await supabase
        .from('agricultural_supplies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSupplies(data || []);
    } catch (error) {
      console.error('Error fetching supplies:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId: string) => {
    if (!user) {
      toast.warning('请先登录后再加入购物车');
      return;
    }

    setAddingToCart(productId);

    try {
      // 由数据库函数原子化累加数量并校验库存，避免「先查后插」的竞态与超卖
      const { error } = await supabase.rpc('add_to_cart', {
        p_product_id: productId,
        p_quantity: 1,
      });

      if (error) throw error;

      toast.success('已加入购物车');
    } catch (error: unknown) {
      console.error('Error adding to cart:', error);
      toast.error('加入购物车失败：' + (getErrorMessage(error)));
    } finally {
      setAddingToCart(null);
    }
  };

  const openReviews = async (supply: Supply) => {
    setReviewTarget(supply);
    setLoadingReviews(true);
    setReviews([]);
    try {
      const { data, error } = await supabase
        .from('product_reviews')
        .select('id, rating, content, created_at, user:users(full_name)')
        .eq('product_id', supply.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      setReviews((data || []) as unknown as Review[]);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('加载评价失败');
    } finally {
      setLoadingReviews(false);
    }
  };

  const buyNow = (supply: Supply) => {
    if (!user) {
      toast.warning('请先登录后再购买');
      return;
    }

    if (supply.purchase_link) {
      window.open(supply.purchase_link, '_blank');
    } else {
      toast.info('该商品暂无购买链接');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-3">农资供应</h1>
        <p className="text-green-50 text-lg">优质农资，助力丰收</p>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 space-y-5">
        <div className="flex flex-wrap gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-green-600 text-white shadow-md scale-105'
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="搜索产品名称、品牌、供应商、规格..."
          className="max-w-xl"
        />
      </div>

      {filteredSupplies.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <Search className="h-14 w-14 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg mb-2">
            {searchTerm ? `没有找到与「${searchTerm}」相关的农资产品` : '暂无农资产品'}
          </p>
          {searchTerm && (
            <button
              onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
              className="mt-2 px-5 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-medium transition-colors"
            >
              清除筛选
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredSupplies.map((supply) => (
            <div
              key={supply.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden border border-gray-100 flex flex-col"
            >
              <div className="h-56 bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden">
                {supply.image_url ? (
                  <img
                    src={supply.image_url}
                    alt={supply.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ShoppingBag className="h-20 w-20 text-gray-300" />
                  </div>
                )}
                {supply.brand && (
                  <div className="absolute top-3 left-3 bg-white px-3 py-1 rounded-full text-xs font-medium text-gray-700 shadow-md">
                    {supply.brand}
                  </div>
                )}
                {supply.stock_quantity < 10 && (
                  <div className="absolute top-3 right-3 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                    仅剩{supply.stock_quantity}件
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-1 mb-2">
                  <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                  <span className="text-sm font-medium text-gray-700">{supply.rating || 4.5}</span>
                  <button
                    onClick={() => openReviews(supply)}
                    className="text-xs text-blue-600 hover:text-blue-700 hover:underline ml-1 transition-colors"
                  >
                    {(supply.review_count || 0) > 0
                      ? `${supply.review_count} 条评价`
                      : categories.find(c => c.id === supply.category)?.label}
                  </button>
                </div>

                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-lg font-bold text-gray-900 line-clamp-2 min-h-[3.5rem] flex-1">
                    {supply.name}
                  </h3>
                  <FavoriteButton targetType="supply" targetId={supply.id} size="sm" className="flex-shrink-0" />
                </div>

                <p className="text-sm text-gray-500 mb-3">
                  规格：{supply.specifications}
                </p>

                {supply.selling_points && supply.selling_points.length > 0 && (
                  <div className="mb-4">
                    <div className="space-y-1">
                      {supply.selling_points.slice(0, 3).map((point, index) => (
                        <div key={index} className="flex items-start gap-1.5 text-xs text-gray-600">
                          <Check className="h-3.5 w-3.5 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="line-clamp-1">{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto">
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-2xl font-bold text-red-600">
                      ¥{supply.price}
                    </span>
                    <span className="text-sm text-gray-500">/ {supply.unit}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => addToCart(supply.id)}
                      disabled={addingToCart === supply.id}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      <span className="text-sm">加入购物车</span>
                    </button>
                    <button
                      onClick={() => buyNow(supply)}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
                    >
                      直接购买
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl shadow-md p-8 border border-blue-100">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">查看更多农资商品</h2>
            <p className="text-gray-600">海量优质农资产品，品类齐全，价格实惠</p>
          </div>
          <a
            href="https://uland.taobao.com/sem/tbsearch?bc_fl_src=tbsite_T9W2LtnM&channelSrp=bingSomama&clk1=8c752835efcfa8c6ba24fadc8cbdd620&commend=all&ie=utf8&initiative_id=tbindexz_20170306&keyword=农资&localImgKey=&msclkid=7b134bfc27b9148dd977230cbca4bd98&page=1&preLoadOrigin=https%3A%2F%2Fwww.taobao.com&q=农资&refpid=mm_2898300158_3078300397_115665800437&search_type=item&sourceId=tb.index&spm=tbpc.pc_sem_alimama%2Fa.search_manual.0&ssid=s5-e&tab=all"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors shadow-md hover:shadow-lg whitespace-nowrap"
          >
            <ExternalLink className="h-5 w-5" />
            前往淘宝农资页面
          </a>
        </div>
      </div>

      <div className="text-center space-y-1 text-xs text-gray-500">
        <p>图片为示意，产品细节请参考文字描述</p>
        <p>部分产品和功能请登录后查看使用</p>
      </div>

      {/* 评价列表弹窗 */}
      {reviewTarget && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[80vh] flex flex-col">
            <div className="px-6 py-5 border-b flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">商品评价</h3>
                <p className="text-sm text-gray-500 mt-1 truncate max-w-sm">{reviewTarget.name}</p>
                <div className="flex items-center gap-1 mt-2">
                  <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                  <span className="font-semibold text-gray-800">{reviewTarget.rating || 4.5}</span>
                  <span className="text-xs text-gray-400">· {reviews.length} 条评价</span>
                </div>
              </div>
              <button
                onClick={() => setReviewTarget(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                aria-label="关闭"
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {loadingReviews ? (
                <div className="flex justify-center py-10">
                  <Loader className="h-6 w-6 animate-spin text-green-600" />
                </div>
              ) : reviews.length === 0 ? (
                <div className="py-12 text-center">
                  <Star className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-400">暂无评价，下单完成后欢迎来评价</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <span className="text-sm font-medium text-gray-800">
                          {r.user?.full_name || '匿名用户'}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(r.created_at).toLocaleDateString('zh-CN')}
                        </span>
                      </div>
                      <div className="flex gap-0.5 mb-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      {r.content && <p className="text-sm text-gray-600 whitespace-pre-wrap">{r.content}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t text-center">
              <button
                onClick={() => setReviewTarget(null)}
                className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
