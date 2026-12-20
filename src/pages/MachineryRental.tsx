import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { SearchInput } from '../components/SearchInput';
import { FavoriteButton } from '../components/FavoriteButton';
import { Loader, Tractor, Sprout, Wheat, Droplets, MapPin, Clock, Award, Check, Upload, Camera, Search } from 'lucide-react';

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
}

interface CreditVerification {
  id_card_verified: boolean;
  face_verified: boolean;
  verification_status: string;
}

type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export function MachineryRental() {
  const { user } = useAuth();
  const toast = useToast();
  const [machinery, setMachinery] = useState<Machinery[]>([]);
  const [filteredMachinery, setFilteredMachinery] = useState<Machinery[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [rentalType, setRentalType] = useState<'daily' | 'monthly'>('daily');
  const [selectedMachine, setSelectedMachine] = useState<Machinery | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [creditVerification, setCreditVerification] = useState<CreditVerification | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('none');
  const [bookingData, setBookingData] = useState({
    startDate: '',
    endDate: '',
    workLocation: '',
    contactName: '',
    contactPhone: '',
    deliveryRequired: false,
    deliveryAddress: '',
    withOperator: false,
  });
  const [verificationData, setVerificationData] = useState({
    idCardFront: null as File | null,
    idCardBack: null as File | null,
    faceImage: null as File | null,
  });

  const categories = [
    { id: 'all', label: '全部设备', icon: null },
    { id: 'tillage', label: '耕作机械', icon: Tractor },
    { id: 'planting', label: '播种机械', icon: Sprout },
    { id: 'harvesting', label: '收获机械', icon: Wheat },
    { id: 'irrigation', label: '灌溉设备', icon: Droplets },
  ];

  const conditionLabels: Record<string, string> = {
    new: '全新',
    excellent: '九成新',
    good: '八成新',
    fair: '七成新',
  };

  useEffect(() => {
    fetchMachinery();
    if (user) {
      checkCreditVerification();
    }
  }, [user]);

  useEffect(() => {
    const keyword = searchTerm.trim().toLowerCase();
    const filtered = machinery.filter((m) => {
      const matchCategory = selectedCategory === 'all' || m.category === selectedCategory;
      if (!matchCategory) return false;
      if (!keyword) return true;

      // 名称/型号/描述/地点/特性/规格值 模糊匹配
      const haystack = [
        m.name, m.model, m.description, m.location, m.current_location,
        ...(m.delivery_locations || []),
        ...(m.features || []),
        ...Object.values(m.specifications || {}),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });

    setFilteredMachinery(filtered);
  }, [selectedCategory, machinery, searchTerm]);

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

  const checkCreditVerification = async () => {
    try {
      const { data, error } = await supabase
        .from('credit_verifications')
        .select('id_card_verified, face_verified, verification_status, verification_notes')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        // 只有 approved 才算通过认证；pending/rejected 不能用于租车
        const approved = data.verification_status === 'approved';
        setCreditVerification(approved ? data : null);
        setVerificationStatus(data.verification_status as VerificationStatus);
      } else {
        setCreditVerification(null);
        setVerificationStatus('none');
      }
    } catch (error) {
      console.error('Error checking credit verification:', error);
    }
  };

  const handleBookingSubmit = async () => {
    if (!user || !selectedMachine) {
      toast.warning('请先登录');
      return;
    }

    if (!creditVerification?.id_card_verified || !creditVerification?.face_verified) {
      toast.warning('请先完成信用认证');
      setShowVerification(true);
      return;
    }

    if (!bookingData.startDate || !bookingData.contactName || !bookingData.contactPhone || !bookingData.workLocation) {
      toast.warning('请填写完整的预约信息');
      return;
    }

    // 用 UTC 计算天数，避免本地时区/DST 导致天数偏差
    const toUTCDay = (dateStr: string): number => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return Date.UTC(y, m - 1, d);
    };

    let totalCost = 0;
    let endDate = bookingData.startDate;
    let rentalDays = 1;

    if (rentalType === 'daily') {
      if (!bookingData.endDate) {
        toast.warning('请选择租赁结束日期');
        return;
      }
      const startDay = toUTCDay(bookingData.startDate);
      const endDay = toUTCDay(bookingData.endDate);
      rentalDays = Math.round((endDay - startDay) / (1000 * 60 * 60 * 24)) + 1;

      if (endDay < startDay || rentalDays < 1) {
        toast.warning('结束日期不能早于开始日期');
        return;
      }
      totalCost = selectedMachine.daily_rate * rentalDays;
      if (bookingData.withOperator && selectedMachine.requires_operator) {
        totalCost += selectedMachine.operator_rate * rentalDays;
      }
      endDate = bookingData.endDate;
    } else {
      const end = new Date(toUTCDay(bookingData.startDate));
      end.setUTCMonth(end.getUTCMonth() + 1);
      endDate = end.toISOString().split('T')[0];
      rentalDays = 30;
      totalCost = selectedMachine.monthly_rate;
      if (bookingData.withOperator && selectedMachine.requires_operator) {
        totalCost += selectedMachine.operator_rate * 30;
      }
    }

    // 兜底：金额与天数不得为负
    if (totalCost < 0 || rentalDays < 1) {
      toast.error('租赁信息无效，请检查日期与租金');
      return;
    }

    try {
      const { error } = await supabase.from('machinery_rentals').insert({
        machinery_id: selectedMachine.id,
        renter_id: user.id,
        start_date: bookingData.startDate,
        end_date: endDate,
        work_location: bookingData.workLocation,
        contact_name: bookingData.contactName,
        contact_phone: bookingData.contactPhone,
        delivery_required: bookingData.deliveryRequired,
        delivery_address: bookingData.deliveryAddress,
        with_operator: bookingData.withOperator,
        total_cost: totalCost,
        rental_days: rentalDays,
        rental_type: rentalType,
        credit_verified: true,
        status: 'pending',
      });

      if (error) throw error;

      toast.success('预约成功！我们会尽快联系您确认订单。');
      setShowBooking(false);
      setBookingData({
        startDate: '',
        endDate: '',
        workLocation: '',
        contactName: '',
        contactPhone: '',
        deliveryRequired: false,
        deliveryAddress: '',
        withOperator: false,
      });
    } catch (error: unknown) {
      toast.error('预约失败：' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleVerificationSubmit = async () => {
    if (!user) {
      toast.warning('请先登录');
      return;
    }

    if (!verificationData.idCardFront || !verificationData.idCardBack || !verificationData.faceImage) {
      toast.warning('请上传所有必需的认证材料');
      return;
    }

    // 已有审核通过或通过中的记录，重复提交无意义
    if (verificationStatus === 'approved' || verificationStatus === 'pending') {
      toast.info('您的认证申请正在处理中，请勿重复提交');
      return;
    }

    try {
      const bucket = 'verification-docs';
      const prefix = `${user.id}/${Date.now()}`;

      // 认证材料上传到私有 bucket，路径按用户隔离，RLS 限制只能访问自己的目录
      const upload = async (file: File, suffix: string): Promise<string> => {
        const path = `${prefix}_${suffix}`;
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        return path;
      };

      const frontPath = await upload(verificationData.idCardFront, 'id_card_front');
      const backPath = await upload(verificationData.idCardBack, 'id_card_back');
      const facePath = await upload(verificationData.faceImage, 'face_image');

      // 只提交认证材料，审核状态由管理员在后台设置，前端绝不写 approved
      const { error: insertError } = await supabase.from('credit_verifications').insert({
        user_id: user.id,
        id_card_front_url: frontPath,
        id_card_back_url: backPath,
        face_image_url: facePath,
        id_card_verified: false,
        face_verified: false,
        verification_status: 'pending',
      });

      if (insertError) throw insertError;

      toast.success('认证材料已提交，请等待管理员审核通过后再租赁设备。');
      setShowVerification(false);
      setVerificationData({ idCardFront: null, idCardBack: null, faceImage: null });
      checkCreditVerification();
    } catch (error: unknown) {
      toast.error('认证提交失败：' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleFileUpload = (type: 'idCardFront' | 'idCardBack' | 'faceImage', file: File) => {
    setVerificationData({ ...verificationData, [type]: file });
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
        <h1 className="text-4xl font-bold mb-3">农机租赁服务</h1>
        <p className="text-green-50 text-lg">专业农机设备租赁，按需选择，灵活方便</p>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">选择设备类型</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`p-4 rounded-lg font-medium transition-all flex flex-col items-center gap-2 ${
                    selectedCategory === cat.id
                      ? 'bg-green-600 text-white shadow-lg scale-105'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {Icon && <Icon className="h-6 w-6" />}
                  <span className="text-sm">{cat.label}</span>
                </button>
              );
            })}
          </div>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="搜索设备名称、型号、地点、功能..."
            className="mt-4 max-w-xl"
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">选择租期</h2>
          <div className="flex gap-3">
            <button
              onClick={() => setRentalType('daily')}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all ${
                rentalType === 'daily'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              按天租
            </button>
            <button
              onClick={() => setRentalType('monthly')}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all ${
                rentalType === 'monthly'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              按月租
            </button>
          </div>
        </div>
      </div>

      {filteredMachinery.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <Search className="h-14 w-14 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg mb-2">
            {searchTerm ? `没有找到与「${searchTerm}」相关的设备` : '暂无可用设备'}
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
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredMachinery.map((machine) => {
            const displayRate = rentalType === 'daily' ? machine.daily_rate : machine.monthly_rate;
            const rateUnit = rentalType === 'daily' ? '天' : '月';

            return (
              <div
                key={machine.id}
                className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden border border-gray-100"
              >
                <div className="h-56 bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden">
                  {machine.image_url ? (
                    <img
                      src={machine.image_url}
                      alt={machine.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Tractor className="h-20 w-20 text-gray-300" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 bg-white px-3 py-1 rounded-full text-sm font-medium text-green-700 shadow-md">
                    {conditionLabels[machine.condition] || '良好'}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-xl font-bold text-gray-900 flex-1">
                      {machine.name}
                    </h3>
                    <FavoriteButton targetType="machinery" targetId={machine.id} size="sm" className="flex-shrink-0" />
                  </div>
                  <p className="text-gray-600 text-sm mb-4">{machine.description}</p>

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

                    <div className="flex items-center gap-2 text-sm">
                      <Award className="h-4 w-4 text-gray-400" />
                      <p className="text-gray-600">
                        设备新旧：<span className="font-medium text-gray-900">{conditionLabels[machine.condition]}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <p className="text-gray-600">
                        剩余：<span className="font-medium text-gray-900">{machine.available_quantity || 1} 台</span>
                      </p>
                    </div>
                  </div>

                  {machine.features && machine.features.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-medium text-gray-500 mb-2">设备功能</p>
                      <div className="flex flex-wrap gap-1.5">
                        {machine.features.slice(0, 4).map((feature, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-green-50 text-green-700 text-xs rounded-md"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t pt-4 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 text-sm">租金</span>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-orange-600">
                          {displayRate}
                        </span>
                        <span className="text-gray-500 text-sm ml-1">元/{rateUnit}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedMachine(machine);
                      setShowBooking(true);
                    }}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-lg transition-colors shadow-md hover:shadow-lg"
                  >
                    选它
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showBooking && selectedMachine && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto"
          onClick={() => setShowBooking(false)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full my-8 p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold text-gray-900">设备租赁预约</h2>
              <button
                onClick={() => setShowBooking(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-5 border border-green-100">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{selectedMachine.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">型号：{selectedMachine.model}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">
                      {rentalType === 'daily' ? selectedMachine.daily_rate : selectedMachine.monthly_rate} 元
                    </div>
                    <div className="text-sm text-gray-600">/{rentalType === 'daily' ? '天' : '月'}</div>
                  </div>
                </div>

                {selectedMachine.specifications && Object.keys(selectedMachine.specifications).length > 0 && (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {Object.entries(selectedMachine.specifications).slice(0, 4).map(([key, value]) => (
                      <div key={key} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600" />
                        <span className="text-gray-700">{key}: {value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {verificationStatus === 'pending' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                  <div className="text-blue-600 mt-0.5">⏳</div>
                  <div className="flex-1">
                    <p className="text-blue-800 font-medium mb-1">认证审核中</p>
                    <p className="text-blue-700 text-sm">认证材料已提交，管理员审核通过后即可租赁设备</p>
                  </div>
                </div>
              )}

              {verificationStatus === 'rejected' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                  <div className="text-red-600 mt-0.5">⚠️</div>
                  <div className="flex-1">
                    <p className="text-red-800 font-medium mb-1">认证未通过</p>
                    <p className="text-red-700 text-sm mb-3">请重新上传材料再次提交认证</p>
                    <button
                      onClick={() => setShowVerification(true)}
                      className="text-sm bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
                    >
                      重新认证
                    </button>
                  </div>
                </div>
              )}

              {verificationStatus === 'none' && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                  <div className="text-yellow-600 mt-0.5">⚠️</div>
                  <div className="flex-1">
                    <p className="text-yellow-800 font-medium mb-1">需要完成信用认证</p>
                    <p className="text-yellow-700 text-sm mb-3">为保障交易安全，租赁设备前需要完成身份认证</p>
                    <button
                      onClick={() => setShowVerification(true)}
                      className="text-sm bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-md transition-colors"
                    >
                      立即认证
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    开始日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={bookingData.startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setBookingData({ ...bookingData, startDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                {rentalType === 'daily' && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      结束日期 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={bookingData.endDate}
                      min={bookingData.startDate || new Date().toISOString().split('T')[0]}
                      onChange={(e) => setBookingData({ ...bookingData, endDate: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>

              {rentalType === 'monthly' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    按月租赁将自动计算为30天，结束日期将为开始日期后的30天
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  作业地址 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bookingData.workLocation}
                  onChange={(e) => setBookingData({ ...bookingData, workLocation: e.target.value })}
                  placeholder="请输入设备作业地址"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    联系人 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookingData.contactName}
                    onChange={(e) => setBookingData({ ...bookingData, contactName: e.target.value })}
                    placeholder="请输入联系人姓名"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    联系电话 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={bookingData.contactPhone}
                    onChange={(e) => setBookingData({ ...bookingData, contactPhone: e.target.value })}
                    placeholder="请输入联系电话"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <input
                    type="checkbox"
                    id="deliveryRequired"
                    checked={bookingData.deliveryRequired}
                    onChange={(e) => setBookingData({ ...bookingData, deliveryRequired: e.target.checked })}
                    className="h-5 w-5 text-green-600 rounded mt-0.5"
                  />
                  <label htmlFor="deliveryRequired" className="text-sm text-gray-700 flex-1">
                    需要配送服务
                  </label>
                </div>

                {bookingData.deliveryRequired && (
                  <input
                    type="text"
                    value={bookingData.deliveryAddress}
                    onChange={(e) => setBookingData({ ...bookingData, deliveryAddress: e.target.value })}
                    placeholder="请输入配送地址"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent mt-3"
                  />
                )}
              </div>

              {selectedMachine.requires_operator && (
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <input
                    type="checkbox"
                    id="withOperator"
                    checked={bookingData.withOperator}
                    onChange={(e) => setBookingData({ ...bookingData, withOperator: e.target.checked })}
                    className="h-5 w-5 text-green-600 rounded mt-0.5"
                  />
                  <label htmlFor="withOperator" className="text-sm text-gray-700 flex-1">
                    需要配备操作员 <span className="font-semibold text-green-600">(+{selectedMachine.operator_rate}元/{rentalType === 'daily' ? '天' : '月'})</span>
                  </label>
                </div>
              )}

              <button
                onClick={handleBookingSubmit}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-4 rounded-lg transition-colors shadow-md hover:shadow-lg"
              >
                提交预约
              </button>
            </div>
          </div>
        </div>
      )}

      {showVerification && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto"
          onClick={() => setShowVerification(false)}
        >
          <div
            className="bg-white rounded-xl max-w-xl w-full my-8 p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold text-gray-900">信用认证</h2>
              <button
                onClick={() => setShowVerification(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  为保障交易安全，请上传身份证照片并完成人脸识别认证。您的信息将被严格保密。
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  身份证正面 <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files && handleFileUpload('idCardFront', e.target.files[0])}
                    className="hidden"
                    id="idCardFront"
                  />
                  <label htmlFor="idCardFront" className="cursor-pointer">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      {verificationData.idCardFront ? (
                        <span className="text-green-600 font-medium">✓ 已上传</span>
                      ) : (
                        '点击上传身份证正面'
                      )}
                    </p>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  身份证背面 <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files && handleFileUpload('idCardBack', e.target.files[0])}
                    className="hidden"
                    id="idCardBack"
                  />
                  <label htmlFor="idCardBack" className="cursor-pointer">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      {verificationData.idCardBack ? (
                        <span className="text-green-600 font-medium">✓ 已上传</span>
                      ) : (
                        '点击上传身份证背面'
                      )}
                    </p>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  人脸识别 <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={(e) => e.target.files && handleFileUpload('faceImage', e.target.files[0])}
                    className="hidden"
                    id="faceImage"
                  />
                  <label htmlFor="faceImage" className="cursor-pointer">
                    <Camera className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      {verificationData.faceImage ? (
                        <span className="text-green-600 font-medium">✓ 已拍摄</span>
                      ) : (
                        '点击拍摄人脸照片'
                      )}
                    </p>
                  </label>
                </div>
              </div>

              <button
                onClick={handleVerificationSubmit}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-4 rounded-lg transition-colors shadow-md hover:shadow-lg"
              >
                提交认证
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-center space-y-1 text-xs text-gray-500">
        <p>图片为示意，产品细节请参考文字描述</p>
        <p>部分产品和功能请登录后查看使用</p>
      </div>
    </div>
  );
}
