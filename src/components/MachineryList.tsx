import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Tractor, Sprout, Wheat, Droplets, MapPin, Clock, Award, Check, Star } from 'lucide-react';

interface Machinery {
  id: string;
  category: string;
  name: string;
  model: string;
  description: string;
  daily_rate: number;
  monthly_rate: number;
  location: string;
  current_location: string;
  delivery_locations: string[];
  available_from: string;
  available_to: string;
  image_url: string;
  requires_operator: boolean;
  operator_rate: number;
  available_quantity: number;
  condition: string;
  features: string[];
  specifications: Record<string, string>;
  rating?: number;
}

interface MachineryListProps {
  selectedCategory: string;
  rentalType: 'daily' | 'monthly';
  onMachineSelect: (machine: Machinery) => void;
  showDetails?: boolean;
}

export function MachineryList({ 
  selectedCategory, 
  rentalType, 
  onMachineSelect,
  showDetails = false 
}: MachineryListProps) {
  const [machinery, setMachinery] = useState<Machinery[]>([]);
  const [filteredMachinery, setFilteredMachinery] = useState<Machinery[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMachine, setSelectedMachine] = useState<Machinery | null>(null);

  const categories = [
    { id: 'all', label: '全部设备', icon: Tractor, color: 'from-blue-500 to-cyan-500' },
    { id: 'tillage', label: '耕作机械', icon: Tractor, color: 'from-green-500 to-emerald-500' },
    { id: 'planting', label: '播种机械', icon: Sprout, color: 'from-lime-500 to-green-500' },
    { id: 'harvesting', label: '收获机械', icon: Wheat, color: 'from-amber-500 to-orange-500' },
    { id: 'irrigation', label: '灌溉设备', icon: Droplets, color: 'from-cyan-500 to-blue-500' },
  ];

  const conditionLabels: Record<string, string> = {
    new: '全新',
    excellent: '九成新',
    good: '八成新',
    fair: '七成新',
  };

  const conditionColors: Record<string, string> = {
    new: 'bg-green-100 text-green-800',
    excellent: 'bg-blue-100 text-blue-800',
    good: 'bg-yellow-100 text-yellow-800',
    fair: 'bg-orange-100 text-orange-800',
  };

  useEffect(() => {
    fetchMachinery();
  }, []);

  useEffect(() => {
    let filtered = machinery;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(m => m.category === selectedCategory);
    }

    setFilteredMachinery(filtered);
  }, [selectedCategory, machinery]);

  const fetchMachinery = async () => {
    try {
      const { data, error } = await supabase
        .from('machinery')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMachinery(data || []);
    } catch (error) {
      console.error('Error fetching machinery:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const categoryInfo = categories.find(cat => cat.id === category);
    return categoryInfo?.icon || Tractor;
  };

  const getDisplayRate = (machine: Machinery) => {
    return rentalType === 'daily' ? machine.daily_rate : machine.monthly_rate;
  };

  const getRateUnit = () => {
    return rentalType === 'daily' ? '天' : '月';
  };

  const calculateTotalCost = (machine: Machinery, days: number = 1, withOperator: boolean = false) => {
    let baseCost = rentalType === 'daily' ? machine.daily_rate * days : machine.monthly_rate;
    if (withOperator && machine.requires_operator) {
      const operatorDays = rentalType === 'daily' ? days : 30;
      baseCost += machine.operator_rate * operatorDays;
    }
    return baseCost;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (filteredMachinery.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <Tractor className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-400 text-lg">暂无可用设备</p>
        <p className="text-gray-500 text-sm mt-2">请尝试选择其他分类</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 设备统计 */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">设备列表</h3>
            <p className="text-sm text-gray-600 mt-1">
              共找到 {filteredMachinery.length} 台设备
              {selectedCategory !== 'all' && `，当前筛选：${categories.find(c => c.id === selectedCategory)?.label}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">租赁方式</p>
            <p className="font-semibold text-blue-600">
              {rentalType === 'daily' ? '按天租赁' : '按月租赁'}
            </p>
          </div>
        </div>
      </div>

      {/* 设备网格 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredMachinery.map((machine) => {
          const CategoryIcon = getCategoryIcon(machine.category);
          const displayRate = getDisplayRate(machine);
          const rateUnit = getRateUnit();

          return (
            <div
              key={machine.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden border border-gray-100 group cursor-pointer"
              onClick={() => onMachineSelect(machine)}
            >
              {/* 图片区域 */}
              <div className="h-56 bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden">
                {machine.image_url ? (
                  <img
                    src={machine.image_url}
                    alt={machine.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <CategoryIcon className="h-20 w-20 text-gray-300" />
                  </div>
                )}
                
                {/* 状态标签 */}
                <div className="absolute top-3 left-3 flex flex-col gap-2">
                  <div className={`px-3 py-1 rounded-full text-sm font-medium shadow-md ${conditionColors[machine.condition]}`}>
                    {conditionLabels[machine.condition] || '良好'}
                  </div>
                  {machine.available_quantity <= 1 && (
                    <div className="bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                      仅剩{machine.available_quantity}台
                    </div>
                  )}
                </div>

                {/* 分类标识 */}
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium text-gray-700 shadow-md flex items-center gap-2">
                  <CategoryIcon className="h-4 w-4" />
                  {categories.find(c => c.id === machine.category)?.label}
                </div>
              </div>

              {/* 内容区域 */}
              <div className="p-5">
                {/* 标题和型号 */}
                <div className="mb-3">
                  <h3 className="text-xl font-bold text-gray-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
                    {machine.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">型号：{machine.model}</p>
                </div>

                {/* 描述 */}
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {machine.description}
                </p>

                {/* 关键信息 */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-gray-900 font-medium">{machine.current_location}</p>
                      <p className="text-gray-500 text-xs mt-0.5">
                        可配送：{machine.delivery_locations?.join('、') || '本地'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">设备状况</span>
                    </div>
                    <span className="font-medium text-gray-900">
                      {conditionLabels[machine.condition]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">可用数量</span>
                    </div>
                    <span className={`font-medium ${machine.available_quantity <= 1 ? 'text-red-600' : 'text-gray-900'}`}>
                      {machine.available_quantity} 台
                    </span>
                  </div>
                </div>

                {/* 特色功能 */}
                {machine.features && machine.features.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">核心功能</p>
                    <div className="flex flex-wrap gap-1.5">
                      {machine.features.slice(0, 3).map((feature, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-md border border-blue-100"
                        >
                          {feature}
                        </span>
                      ))}
                      {machine.features.length > 3 && (
                        <span className="px-2 py-1 bg-gray-50 text-gray-600 text-xs rounded-md border border-gray-200">
                          +{machine.features.length - 3}更多
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 技术规格预览 */}
                {machine.specifications && Object.keys(machine.specifications).length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">主要参数</p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(machine.specifications).slice(0, 2).map(([key, value]) => (
                        <div key={key} className="flex items-center gap-1.5">
                          <Check className="h-3 w-3 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700 truncate">{key}: {value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 价格和操作 */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <span className="text-gray-600 text-sm">租赁价格</span>
                      {machine.requires_operator && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {machine.operator_rate > 0 ? `操作员 ${machine.operator_rate}元/${rateUnit}` : '含操作员'}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-orange-600">
                        {displayRate}
                      </span>
                      <span className="text-gray-500 text-sm ml-1">元/{rateUnit}</span>
                    </div>
                  </div>

                  <button className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold py-3 rounded-lg transition-all shadow-md hover:shadow-lg transform group-hover:scale-[1.02]">
                    立即租赁
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部信息 */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
        <div className="text-center">
          <h4 className="font-semibold text-gray-800 mb-2">找不到合适的设备？</h4>
          <p className="text-gray-600 text-sm mb-4">
            我们有专业的客服团队为您推荐最适合的农机设备
          </p>
          <div className="flex justify-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-700">
              <Star className="h-4 w-4 text-yellow-500" />
              <span>专业设备推荐</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Check className="h-4 w-4 text-green-500" />
              <span>免费技术咨询</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Award className="h-4 w-4 text-blue-500" />
              <span>售后保障</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}