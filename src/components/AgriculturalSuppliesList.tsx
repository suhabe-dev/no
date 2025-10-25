import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ShoppingCart, Package, Star, Check, Truck, Shield, Zap } from 'lucide-react';

interface AgriculturalSupply {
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
}

interface AgriculturalSuppliesListProps {
  selectedCategory: string;
  onAddToCart: (productId: string) => void;
  addingToCart: string | null;
}

export function AgriculturalSuppliesList({ 
  selectedCategory, 
  onAddToCart, 
  addingToCart 
}: AgriculturalSuppliesListProps) {
  const [supplies, setSupplies] = useState<AgriculturalSupply[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSupply, setSelectedSupply] = useState<AgriculturalSupply | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchSupplies();
  }, [selectedCategory]);

  const fetchSupplies = async () => {
    try {
      let query = supabase
        .from('agricultural_supplies')
        .select('*')
        .order('created_at', { ascending: false });

      if (selectedCategory !== 'all') {
        query = query.eq('category', selectedCategory);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSupplies(data || []);
    } catch (error) {
      console.error('Error fetching agricultural supplies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProductClick = (supply: AgriculturalSupply) => {
    setSelectedSupply(supply);
    setShowDetailModal(true);
  };

  const buyNow = (supply: AgriculturalSupply) => {
    if (supply.purchase_link) {
      window.open(supply.purchase_link, '_blank');
    } else {
      alert('该商品暂无购买链接');
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'seeds':
        return '🌱';
      case 'fertilizer':
        return '💊';
      case 'pesticide':
        return '🐛';
      case 'tools':
        return '🛠️';
      default:
        return '📦';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'seeds':
        return '种子';
      case 'fertilizer':
        return '化肥';
      case 'pesticide':
        return '农药';
      case 'tools':
        return '农具';
      default:
        return '其他';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (supplies.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-400 text-lg">暂无农资产品</p>
        <p className="text-gray-500 text-sm mt-2">请尝试选择其他分类</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {supplies.map((supply) => (
          <div
            key={supply.id}
            className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden border border-gray-100 flex flex-col"
          >
            <div 
              className="h-56 bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden cursor-pointer"
              onClick={() => handleProductClick(supply)}
            >
              {supply.image_url ? (
                <img
                  src={supply.image_url}
                  alt={supply.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package className="h-20 w-20 text-gray-300" />
                </div>
              )}
              
              {/* 品牌标签 */}
              {supply.brand && (
                <div className="absolute top-3 left-3 bg-white px-3 py-1 rounded-full text-xs font-medium text-gray-700 shadow-md">
                  {supply.brand}
                </div>
              )}
              
              {/* 库存提示 */}
              {supply.stock_quantity < 10 && (
                <div className="absolute top-3 right-3 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                  仅剩{supply.stock_quantity}件
                </div>
              )}
              
              {/* 分类标识 */}
              <div className="absolute bottom-3 left-3 bg-green-600 text-white px-2 py-1 rounded-md text-xs font-medium">
                {getCategoryIcon(supply.category)} {getCategoryLabel(supply.category)}
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              {/* 评分和分类 */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                  <span className="text-sm font-medium text-gray-700">{supply.rating || 4.5}</span>
                </div>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {getCategoryLabel(supply.category)}
                </span>
              </div>

              {/* 产品名称 */}
              <h3 
                className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 min-h-[3.5rem] cursor-pointer hover:text-green-600 transition-colors"
                onClick={() => handleProductClick(supply)}
              >
                {supply.name}
              </h3>

              {/* 规格 */}
              <p className="text-sm text-gray-500 mb-3">
                {supply.specifications}
              </p>

              {/* 卖点 */}
              {supply.selling_points && supply.selling_points.length > 0 && (
                <div className="mb-4">
                  <div className="space-y-1">
                    {supply.selling_points.slice(0, 3).map((point, index) => (
                      <div key={index} className="flex items-start gap-1.5 text-xs