import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader, Cloud, AlertCircle, Sparkles, Brain, TrendingUp } from 'lucide-react';
import { PestWarningForm } from '../components/PestWarningForm';
import { PestWarningDisplay } from '../components/PestWarningDisplay';

interface PestWarning {
  id: string;
  location: string;
  crop_type: string;
  pest_type: string;
  risk_level: string;
  prevention_measures: string;
  ai_analysis?: string;
  start_date?: string;
  end_date?: string;
  valid_from: string;
  valid_to: string;
  created_at: string;
}

interface WeatherData {
  city: string;
  realtime: {
    temperature: string;
    humidity: string;
    info: string;
    wid: string;
    direct: string;
    power: string;
    aqi: string;
  };
  future: Array<{
    date: string;
    temperature: string;
    weather: string;
    direct: string;
  }>;
}

interface WeatherResponse {
  reason: string;
  result?: WeatherData;
  error_code: number;
}

export function PestControl() {
  const [warnings, setWarnings] = useState<PestWarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [searchCity, setSearchCity] = useState('');

  useEffect(() => {
    fetchWarnings();
  }, []);

  const fetchWarnings = async () => {
    try {
      const { data, error } = await supabase
        .from('pest_warnings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWarnings(data || []);
    } catch (error) {
      console.error('Error fetching warnings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeather = async (cityName: string) => {
    setWeatherLoading(true);
    setWeatherError(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/weather?city=${encodeURIComponent(cityName)}`;
      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
      });

      const data: WeatherResponse = await response.json();

      if (data.error_code === 0 && data.result) {
        setWeather(data.result);
      } else {
        setWeatherError('无法获取天气信息，请检查城市名称');
      }
    } catch (err) {
      setWeatherError('获取天气信息失败');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleWeatherSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCity.trim()) {
      fetchWeather(searchCity.trim());
    }
  };

  const handleWarningSuccess = () => {
    fetchWarnings();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-8 w-8 animate-spin text-red-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-amber-500"></div>
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 right-10 text-8xl animate-float">🐛</div>
          <div className="absolute bottom-10 left-10 text-8xl animate-float" style={{ animationDelay: '1s' }}>🌾</div>
        </div>
        <div className="relative p-12 text-white">
          <div className="flex items-center justify-center mb-6">
            <Brain className="h-16 w-16 mr-4 animate-pulse-slow" />
            <div>
              <h1 className="text-5xl font-bold mb-2">AI灾虫害预警防控</h1>
              <p className="text-xl text-orange-50 flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                人工智能驱动 · 精准预测 · 科学防控
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
              <div className="text-3xl mb-2">🎯</div>
              <div className="font-bold text-lg">智能分析</div>
              <div className="text-sm text-orange-100">AI深度学习算法</div>
            </div>
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
              <div className="text-3xl mb-2">⚡</div>
              <div className="font-bold text-lg">实时预警</div>
              <div className="text-sm text-orange-100">24小时监测预警</div>
            </div>
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
              <div className="text-3xl mb-2">🛡️</div>
              <div className="font-bold text-lg">专业方案</div>
              <div className="text-sm text-orange-100">定制化防治策略</div>
            </div>
          </div>
        </div>
      </section>

      <section className="glass-effect rounded-2xl shadow-xl p-8 border border-blue-100">
        <div className="flex items-center mb-6">
          <div className="bg-gradient-to-br from-blue-400 to-cyan-500 rounded-xl p-3 mr-4">
            <Cloud className="h-8 w-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">天气数据查询</h2>
            <p className="text-sm text-gray-600">获取实时天气信息，提升预警精准度</p>
          </div>
        </div>

        <form onSubmit={handleWeatherSearch} className="mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              placeholder="输入城市名称（如：北京、上海、苏州）"
              className="flex-1 px-5 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-all text-gray-800"
            />
            <button
              type="submit"
              disabled={weatherLoading}
              className="px-8 py-3 gradient-blue text-white rounded-xl font-medium hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-md"
            >
              {weatherLoading ? '查询中...' : '查询天气'}
            </button>
          </div>
        </form>

        {weatherError && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center text-red-600">
              <AlertCircle className="h-5 w-5 mr-2" />
              <p className="text-sm font-medium">{weatherError}</p>
            </div>
          </div>
        )}

        {weather && (
          <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-4xl font-bold mb-2">{weather.city}</h3>
                <p className="text-lg text-blue-100 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {weather.realtime.info}
                </p>
              </div>
              <div className="text-right">
                <div className="text-6xl font-bold">{weather.realtime.temperature}°C</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-blue-400 border-opacity-30">
              <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-3">
                <div className="text-xs text-blue-100 mb-1">湿度</div>
                <div className="text-xl font-bold">{weather.realtime.humidity}%</div>
              </div>
              <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-3">
                <div className="text-xs text-blue-100 mb-1">风向风力</div>
                <div className="text-xl font-bold text-sm">{weather.realtime.direct} {weather.realtime.power}</div>
              </div>
              <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-3">
                <div className="text-xs text-blue-100 mb-1">空气质量</div>
                <div className="text-xl font-bold">AQI {weather.realtime.aqi}</div>
              </div>
            </div>
          </div>
        )}

        {!weather && !weatherError && !weatherLoading && (
          <div className="text-center py-12 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl border-2 border-dashed border-blue-200">
            <Cloud className="h-20 w-20 mx-auto mb-4 text-blue-400 animate-float" />
            <p className="text-blue-900 text-lg font-medium mb-2">请输入城市名称查询天气预报</p>
            <p className="text-sm text-blue-600">天气数据将帮助AI进行更精准的病虫害预测分析</p>
          </div>
        )}
      </section>

      <PestWarningForm weather={weather?.realtime} onSuccess={handleWarningSuccess} />

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-red-400 to-orange-500 rounded-xl p-3">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">我的预警记录</h2>
              <p className="text-sm text-gray-600">AI生成的专业病虫害防控方案</p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white px-5 py-2 rounded-full font-bold shadow-lg">
            共 {warnings.length} 条预警
          </div>
        </div>

        <PestWarningDisplay warnings={warnings} />
      </section>

      <section className="glass-effect rounded-2xl shadow-xl p-8 border border-green-100">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-3">专业防控建议</h2>
          <p className="text-gray-600">科学方法，有效防治</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="group bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-6 hover:shadow-xl transition-all hover:-translate-y-2">
            <div className="bg-green-100 rounded-2xl w-16 h-16 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="text-4xl">🔍</span>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-3">定期监测</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              定期巡查田间，及早发现病虫害迹象，做到早发现、早预防、早治疗
            </p>
          </div>
          <div className="group bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl p-6 hover:shadow-xl transition-all hover:-translate-y-2">
            <div className="bg-blue-100 rounded-2xl w-16 h-16 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="text-4xl">💊</span>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-3">科学用药</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              按照推荐剂量精准使用农药，避免过量施用，注意用药安全间隔期
            </p>
          </div>
          <div className="group bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-orange-200 rounded-2xl p-6 hover:shadow-xl transition-all hover:-translate-y-2">
            <div className="bg-orange-100 rounded-2xl w-16 h-16 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="text-4xl">🌾</span>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-3">生态防控</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              优先采用生物防治、物理防治等绿色环保方法，减少化学农药使用
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
