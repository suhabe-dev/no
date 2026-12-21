import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Wrench, Clock, DollarSign, CheckCircle, Calendar as CalendarIcon, X } from 'lucide-react';

interface MaintenancePackage {
  id: string;
  name: string;
  service_type: string;
  description: string;
  service_items: string;
  price: number;
  duration_hours: number;
  applicable_scenarios: string;
}

export function MaintenancePackages() {
  const { user } = useAuth();
  const toast = useToast();
  const [packages, setPackages] = useState<MaintenancePackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<MaintenancePackage | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [bookingForm, setBookingForm] = useState({
    contactName: '',
    contactPhone: '',
    location: '',
    machineryInfo: '',
  });

  const timeSlots = [
    '08:00-10:00',
    '10:00-12:00',
    '14:00-16:00',
    '16:00-18:00',
  ];

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('maintenance_packages')
        .select('*')
        .eq('service_type', 'routine')
        .order('price');

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPackage = (pkg: MaintenancePackage) => {
    if (!user) {
      toast.warning('请先登录');
      return;
    }
    setSelectedPackage(pkg);
    setShowBookingModal(true);
  };

  const handleBooking = async () => {
    if (!user || !selectedPackage) return;

    if (!selectedDate || !selectedTime || !bookingForm.contactName || !bookingForm.contactPhone || !bookingForm.location) {
      toast.warning('请填写完整信息');
      return;
    }

    try {
      const { error } = await supabase.from('maintenance_bookings').insert({
        user_id: user.id,
        package_id: selectedPackage.id,
        scheduled_date: selectedDate,
        scheduled_time: selectedTime,
        contact_name: bookingForm.contactName,
        contact_phone: bookingForm.contactPhone,
        location: bookingForm.location,
        machinery_info: bookingForm.machineryInfo,
        status: 'pending',
      });

      if (error) throw error;

      toast.success('预约成功！我们会尽快与您联系确认服务时间。');
      setShowBookingModal(false);
      setSelectedPackage(null);
      setSelectedDate('');
      setSelectedTime('');
      setBookingForm({
        contactName: '',
        contactPhone: '',
        location: '',
        machineryInfo: '',
      });
    } catch (error: unknown) {
      toast.error('预约失败：' + (getErrorMessage(error)));
    }
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <>
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center">
            <Wrench className="h-6 w-6 mr-2 text-orange-600" />
            常规保养套餐
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4">
                      <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                      <p className="text-orange-50 text-sm mt-1">{pkg.description}</p>
                    </div>
                    <div className="p-6">
                      <div className="space-y-3 mb-6">
                        <div className="flex items-center text-gray-700">
                          <DollarSign className="h-5 w-5 mr-2 text-orange-600" />
                          <span className="font-bold text-2xl text-orange-600">¥{pkg.price}</span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Clock className="h-5 w-5 mr-2 text-gray-400" />
                          <span>服务时长：约 {pkg.duration_hours} 小时</span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h4 className="font-semibold text-gray-800 mb-2">服务项目</h4>
                        <ul className="space-y-1">
                          {pkg.service_items.split('\n').map((item, idx) => (
                            <li key={idx} className="flex items-start text-sm text-gray-600">
                              <CheckCircle className="h-4 w-4 mr-2 text-green-500 flex-shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {pkg.applicable_scenarios && (
                        <div className="mb-6">
                          <h4 className="font-semibold text-gray-800 mb-2">适用场景</h4>
                          <div className="text-sm text-gray-600 space-y-1">
                            {pkg.applicable_scenarios.split('\n').map((scenario, idx) => (
                              <div key={idx} className="flex items-start">
                                <span className="text-orange-500 mr-2">•</span>
                                <span>{scenario}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => handleSelectPackage(pkg)}
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 rounded-lg transition-colors"
                      >
                        选择此套餐
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
      </div>

      {showBookingModal && selectedPackage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">预约服务</h2>
              <button
                onClick={() => setShowBookingModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-orange-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-800 mb-1">{selectedPackage.name}</h3>
                <p className="text-sm text-gray-600 mb-2">{selectedPackage.description}</p>
                <div className="flex justify-between text-sm">
                  <span className="text-orange-600 font-bold">¥{selectedPackage.price}</span>
                  <span className="text-gray-500">约{selectedPackage.duration_hours}小时</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <CalendarIcon className="inline h-4 w-4 mr-1" />
                  选择日期
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>

              {selectedDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    选择时段
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelectedTime(slot)}
                        className={`px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                          selectedTime === slot
                            ? 'border-orange-600 bg-orange-50 text-orange-600'
                            : 'border-gray-200 hover:border-orange-300'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-800 mb-4">农户信息</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      联系人姓名 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="请输入您的姓名"
                      value={bookingForm.contactName}
                      onChange={(e) => setBookingForm({ ...bookingForm, contactName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      联系电话 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="请输入您的手机号码"
                      value={bookingForm.contactPhone}
                      onChange={(e) => setBookingForm({ ...bookingForm, contactPhone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      农机位置 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="请输入详细地址（如：XX村XX号）"
                      value={bookingForm.location}
                      onChange={(e) => setBookingForm({ ...bookingForm, location: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      农机信息
                    </label>
                    <textarea
                      placeholder="请填写设备型号、品牌、使用年限等信息"
                      value={bookingForm.machineryInfo}
                      onChange={(e) => setBookingForm({ ...bookingForm, machineryInfo: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      rows={3}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleBooking}
                disabled={!selectedDate || !selectedTime || !bookingForm.contactName || !bookingForm.contactPhone || !bookingForm.location}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确认预约
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
