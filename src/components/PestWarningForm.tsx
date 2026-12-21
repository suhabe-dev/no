import React, { useState } from 'react';
import { getErrorMessage } from '../lib/error';
import { AlertTriangle, Loader, Calendar, MapPin, Sprout } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface WeatherData {
  temperature: string;
  humidity: string;
  info: string;
  direct: string;
  power: string;
  aqi: string;
}

interface PestWarningFormProps {
  weather?: WeatherData | null;
  onSuccess: () => void;
}

export function PestWarningForm({ weather, onSuccess }: PestWarningFormProps) {
  const [location, setLocation] = useState('');
  const [cropType, setCropType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!location || !cropType || !startDate || !endDate) {
      setError('请填写所有必填信息');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end <= start) {
      setError('结束日期必须晚于开始日期');
      return;
    }

    setGenerating(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-pest-warning`;
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setError('请先登录');
        setGenerating(false);
        return;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          location,
          cropType,
          startDate,
          endDate,
          weather: weather || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '生成预警失败');
      }

      setLocation('');
      setCropType('');
      setStartDate('');
      setEndDate('');
      setError(null);
      onSuccess();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center mb-4">
        <AlertTriangle className="h-6 w-6 text-red-500 mr-2" />
        <h2 className="text-xl font-bold text-gray-800">AI病虫害预警生成</h2>
      </div>

      <p className="text-gray-600 mb-6 text-sm">
        填写以下信息，AI将基于您的地理位置、作物类型、时间范围和天气数据，生成专业的病虫害预警和防治方案
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
            <MapPin className="h-4 w-4 mr-1" />
            地理位置
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="例如：江苏省苏州市吴中区"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            disabled={generating}
          />
        </div>

        <div>
          <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
            <Sprout className="h-4 w-4 mr-1" />
            农作物类型
            <span className="text-red-500 ml-1">*</span>
          </label>
          <select
            value={cropType}
            onChange={(e) => setCropType(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            disabled={generating}
          >
            <option value="">请选择作物类型</option>
            <option value="水稻">水稻</option>
            <option value="小麦">小麦</option>
            <option value="玉米">玉米</option>
            <option value="大豆">大豆</option>
            <option value="油菜">油菜</option>
            <option value="棉花">棉花</option>
            <option value="蔬菜">蔬菜</option>
            <option value="果树">果树</option>
            <option value="茶叶">茶叶</option>
            <option value="其他">其他</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              <Calendar className="h-4 w-4 mr-1" />
              开始日期
              <span className="text-red-500 ml-1">*</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={today}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              disabled={generating}
            />
          </div>

          <div>
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              <Calendar className="h-4 w-4 mr-1" />
              结束日期
              <span className="text-red-500 ml-1">*</span>
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate || today}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              disabled={generating}
            />
          </div>
        </div>

        {weather && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-blue-900 mb-2">当前天气数据</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-blue-800">
              <div>温度: {weather.temperature}°C</div>
              <div>湿度: {weather.humidity}%</div>
              <div>天气: {weather.info}</div>
              <div>风向: {weather.direct}</div>
              <div>风力: {weather.power}</div>
              <div>AQI: {weather.aqi}</div>
            </div>
            <p className="text-xs text-blue-600 mt-2">
              AI将结合天气数据进行更准确的病虫害预测
            </p>
          </div>
        )}

        {!weather && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-yellow-800">
              提示：如果您在上方查询了天气信息，AI将结合天气数据提供更准确的预警
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={generating || !location || !cropType || !startDate || !endDate}
          className="w-full bg-gradient-to-r from-red-500 to-orange-500 text-white px-6 py-3 rounded-lg font-medium hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {generating ? (
            <>
              <Loader className="h-5 w-5 animate-spin" />
              AI正在生成预警方案...
            </>
          ) : (
            <>
              <AlertTriangle className="h-5 w-5" />
              生成AI病虫害预警
            </>
          )}
        </button>

        {(!location || !cropType || !startDate || !endDate) && (
          <p className="text-xs text-gray-500 text-center">
            请填写所有必填信息后生成预警
          </p>
        )}
      </form>
    </div>
  );
}
