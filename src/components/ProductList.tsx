import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MapPin, Package, Phone, Mail, Award, Truck, ShoppingCart } from 'lucide-react';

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
}

interface Cooperative {
  id: string;
  name: string;
  contact_person: string;
  contact_phone: string;
  contact_email: string;
  certification: string[];
  rating: number;
}

interface ProductListProps {
  selectedCategory: string;
  selectedMode: string;
}

export function ProductList({ selectedCategory, selectedMode }: ProductListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cooperatives, setCooperatives] = useState<{ [key: string]: Cooperative }>({});
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, selectedMode]);

  const fetchProducts = async () => {
    try {
      let query = supabase.from('products').select('*');

      if (selectedCategory !== 'all') {
        query = query.eq('category', selectedCategory);
      }

      if (selectedMode !== 'all') {
        query = query.eq('transaction_mode', selectedMode);
      }

      const { data: productsData, error: productsError } = await query.order('is_featured', { ascending: false });

      if (productsError) throw productsError;

      const cooperativeIds = [...new Set(productsData?.map(p => p.cooperative_id).filter(Boolean))];

      if (cooperativeIds.length > 0) {
        const { data: cooperativesData } = await supabase
          .from('farmer_cooperatives')
          .select('*')
          .in('id', cooperativeIds);

        const coopMap: { [key: string]: Cooperative } = {};
        cooperativesData?.forEach(coop => {
          coopMap[coop.id] = coop;
        });
        setCooperatives(coopMap);
      }

      setProducts(productsData || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setShowDetailModal(true);
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">暂无产品</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => {
          const cooperative = cooperatives[product.cooperative_id];
          return (
            <div
              key={product.id}
              onClick={() => handleProductClick(product)}
              className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow overflow-hidden cursor-pointer"
            >
              <div className="relative h-56 bg-gray-100">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-400 to-teal-500">
                    <Package className="h-20 w-20 text-white opacity-50" />
                  </div>
                )}
                {product.tags && product.tags.length > 0 && (
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    {product.tags.slice(0, 2).map((tag, idx) => (
                      <span
                        key={idx}
                        className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="text-lg font-bold text-gray-800 mb-2">{product.name}</h3>

                <div className="flex items-center text-sm text-gray-600 mb-3">
                  <MapPin className="h-4 w-4 mr-1 text-orange-500" />
                  {product.origin}
                </div>

                <div className="mb-3">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-2xl font-bold text-orange-600">
                      ¥{product.price}
                    </span>
                    <span className="text-sm text-gray-500">/{product.unit}</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    起订量：{product.min_order} {product.unit}
                  </p>
                </div>

                {cooperative && (
                  <div className="border-t pt-3 mb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-700">
                        <Award className="h-4 w-4 mr-1 text-blue-500" />
                        <span className="font-medium">{cooperative.name}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="text-yellow-500">⭐</span>
                        <span className="text-sm text-gray-600 ml-1">{cooperative.rating}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center text-xs text-gray-500 mb-3">
                  <Truck className="h-3 w-3 mr-1" />
                  {product.shipping_method}
                </div>

                <button className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  查看详情
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showDetailModal && selectedProduct && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowDetailModal(false)}
        >
          <div
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <div className="h-96 bg-gray-100">
                {selectedProduct.image_url ? (
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-400 to-teal-500">
                    <Package className="h-32 w-32 text-white opacity-50" />
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <div className="flex items-start justify-between mb-3">
                  <h2 className="text-3xl font-bold text-gray-800">{selectedProduct.name}</h2>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-orange-600">
                      ¥{selectedProduct.price}
                    </div>
                    <div className="text-sm text-gray-500">/{selectedProduct.unit}</div>
                  </div>
                </div>

                {selectedProduct.tags && selectedProduct.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {selectedProduct.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="bg-orange-100 text-orange-700 text-sm px-3 py-1 rounded-full font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                  <div>
                    <p className="text-gray-500">产地</p>
                    <p className="font-medium flex items-center">
                      <MapPin className="h-4 w-4 mr-1 text-orange-500" />
                      {selectedProduct.origin}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">起订量</p>
                    <p className="font-medium">{selectedProduct.min_order} {selectedProduct.unit}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">库存</p>
                    <p className="font-medium">{selectedProduct.stock} {selectedProduct.unit}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">运输方式</p>
                    <p className="font-medium flex items-center">
                      <Truck className="h-4 w-4 mr-1" />
                      {selectedProduct.shipping_method}
                    </p>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="font-semibold text-gray-800 mb-2">产品描述</h3>
                  <p className="text-gray-600">{selectedProduct.description}</p>
                </div>
              </div>

              {cooperatives[selectedProduct.cooperative_id] && (
                <div className="border-t pt-6">
                  <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-blue-500" />
                    合作社信息
                  </h3>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">合作社名称</p>
                        <p className="font-medium text-gray-800">
                          {cooperatives[selectedProduct.cooperative_id].name}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">评分</p>
                        <p className="font-medium text-gray-800 flex items-center">
                          <span className="text-yellow-500 mr-1">⭐</span>
                          {cooperatives[selectedProduct.cooperative_id].rating}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center">
                          <Phone className="h-4 w-4 mr-1" />
                          联系电话
                        </p>
                        <p className="font-medium text-blue-600">
                          {cooperatives[selectedProduct.cooperative_id].contact_phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center">
                          <Mail className="h-4 w-4 mr-1" />
                          联系邮箱
                        </p>
                        <p className="font-medium text-blue-600">
                          {cooperatives[selectedProduct.cooperative_id].contact_email || '暂无'}
                        </p>
                      </div>
                    </div>
                    {cooperatives[selectedProduct.cooperative_id].certification && cooperatives[selectedProduct.cooperative_id].certification.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm text-gray-600 mb-2">资质认证</p>
                        <div className="flex flex-wrap gap-2">
                          {cooperatives[selectedProduct.cooperative_id].certification.map((cert, idx) => (
                            <span
                              key={idx}
                              className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full font-medium"
                            >
                              {cert}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6 flex gap-3">
                <button className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-3 rounded-lg transition-colors">
                  立即购买
                </button>
                <button className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 rounded-lg transition-colors">
                  联系卖家
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
