import React from 'react';
import { AlertTriangle, MapPin, Calendar, TrendingUp, FileText } from 'lucide-react';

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

interface PestWarningDisplayProps {
  warnings: PestWarning[];
}

export function PestWarningDisplay({ warnings }: PestWarningDisplayProps) {
  const getRiskColor = (level: string) => {
    const colorMap: { [key: string]: string } = {
      low: 'bg-green-100 text-green-800 border-green-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      high: 'bg-red-100 text-red-800 border-red-300',
    };
    return colorMap[level] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getRiskLabel = (level: string) => {
    const labelMap: { [key: string]: string } = {
      low: '低风险',
      medium: '中风险',
      high: '高风险',
    };
    return labelMap[level] || level;
  };

  const getRiskBorderColor = (level: string) => {
    const colorMap: { [key: string]: string } = {
      low: 'border-green-500',
      medium: 'border-yellow-500',
      high: 'border-red-500',
    };
    return colorMap[level] || 'border-gray-500';
  };

  const getRiskIconColor = (level: string) => {
    const colorMap: { [key: string]: string } = {
      low: 'text-green-500',
      medium: 'text-yellow-500',
      high: 'text-red-500',
    };
    return colorMap[level] || 'text-gray-500';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  if (warnings.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">暂无预警信息</p>
        <p className="text-gray-400 text-sm mt-2">请填写信息生成AI病虫害预警</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {warnings.map((warning) => (
        <div
          key={warning.id}
          className={`bg-white rounded-lg shadow-lg border-l-4 ${getRiskBorderColor(warning.risk_level)} overflow-hidden`}
        >
          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <AlertTriangle className={`h-6 w-6 mr-2 ${getRiskIconColor(warning.risk_level)}`} />
                  <h3 className="text-2xl font-bold text-gray-800">
                    {warning.pest_type}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <span className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    {warning.location}
                  </span>
                  <span className="flex items-center">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    {warning.crop_type}
                  </span>
                  {warning.start_date && warning.end_date && (
                    <span className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {formatDate(warning.start_date)} - {formatDate(warning.end_date)}
                    </span>
                  )}
                </div>
              </div>
              <span
                className={`px-4 py-2 rounded-full text-sm font-bold border-2 ${getRiskColor(warning.risk_level)}`}
              >
                {getRiskLabel(warning.risk_level)}
              </span>
            </div>

            {warning.ai_analysis && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-center mb-2">
                  <FileText className="h-5 w-5 text-blue-600 mr-2" />
                  <h4 className="font-semibold text-blue-900">AI分析报告</h4>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {warning.ai_analysis}
                </p>
              </div>
            )}

            <div className="bg-gradient-to-br from-orange-50 to-red-50 border border-orange-200 rounded-lg p-5">
              <h4 className="font-bold text-gray-800 mb-3 flex items-center">
                <span className="bg-orange-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-2">
                  !
                </span>
                防治方案
              </h4>
              <div className="text-gray-700 text-sm leading-relaxed space-y-2 whitespace-pre-line">
                {warning.prevention_measures}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center text-xs text-gray-500">
              <span>
                预警有效期：{formatDate(warning.valid_from)} 至 {formatDate(warning.valid_to)}
              </span>
              <span>
                生成时间：{formatDate(warning.created_at)}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
