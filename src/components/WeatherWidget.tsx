import React, { useState, useEffect } from 'react';
import { Cloud, Droplets, Wind, AlertCircle } from 'lucide-react';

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

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState('苏州');
  const [searchCity, setSearchCity] = useState('');

  const fetchWeather = async (cityName: string) => {
    setLoading(true);
    setError(null);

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
        setCity(cityName);
      } else {
        setError('无法获取天气信息');
      }
    } catch (err) {
      setError('获取天气信息失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(city);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCity.trim()) {
      fetchWeather(searchCity.trim());
      setSearchCity('');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center text-red-600">
          <AlertCircle className="h-5 w-5 mr-2" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!weather) {
    return null;
  }

  return (
    <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
      <form onSubmit={handleSearch} className="mb-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="输入城市名称..."
            className="flex-1 px-4 py-2 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
          >
            查询
          </button>
        </div>
      </form>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold">{weather.city}</h3>
            <p className="text-blue-100">{weather.realtime.info}</p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold">{weather.realtime.temperature}°C</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-blue-400">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5" />
            <div>
              <div className="text-xs text-blue-100">湿度</div>
              <div className="font-medium">{weather.realtime.humidity}%</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5" />
            <div>
              <div className="text-xs text-blue-100">风向</div>
              <div className="font-medium">{weather.realtime.direct}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            <div>
              <div className="text-xs text-blue-100">AQI</div>
              <div className="font-medium">{weather.realtime.aqi}</div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-blue-400">
          <h4 className="font-medium mb-3">未来天气</h4>
          <div className="grid grid-cols-5 gap-2">
            {weather.future.slice(0, 5).map((day, index) => (
              <div key={index} className="text-center bg-blue-600 bg-opacity-50 rounded-lg p-2">
                <div className="text-xs text-blue-100 mb-1">
                  {new Date(day.date).getMonth() + 1}/{new Date(day.date).getDate()}
                </div>
                <div className="text-sm font-medium mb-1">{day.weather}</div>
                <div className="text-xs">{day.temperature}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
