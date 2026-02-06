import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../services/api';

interface MonitorConfig {
  monitor_keyword: string;
  monitor_match_mode: 'contains' | 'startswith' | 'exact';
}

export const MonitorConfig: React.FC = () => {
  const [config, setConfig] = useState<MonitorConfig>({
    monitor_keyword: '客户',
    monitor_match_mode: 'contains'
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const response = await apiFetch('/api/ai/config');
      const data = await response.json();
      if (data.success) {
        setConfig({
          monitor_keyword: data.config.monitor_keyword || '客户',
          monitor_match_mode: data.config.monitor_match_mode || 'contains'
        });
      }
    } catch (error) {
      console.error('Failed to load config:', error);
      setMessage({ type: 'error', text: '加载配置失败' });
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const response = await apiFetch('/api/ai/config', {
        method: 'POST',
        body: JSON.stringify(config)
      });

      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: '配置保存成功！监听器将在下次扫描时生效' });
      } else {
        setMessage({ type: 'error', text: '保存失败：' + data.error });
      }
    } catch (error) {
      console.error('Failed to save config:', error);
      setMessage({ type: 'error', text: '保存失败，请检查网络连接' });
    } finally {
      setSaving(false);
    }
  };

  const handleKeywordChange = (value: string) => {
    setConfig(prev => ({ ...prev, monitor_keyword: value }));
    setMessage(null);
  };

  const handleMatchModeChange = (value: 'contains' | 'startswith' | 'exact') => {
    setConfig(prev => ({ ...prev, monitor_match_mode: value }));
    setMessage(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-slate-200/60 shadow-sm relative overflow-hidden">
        {/* 装饰元素 */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">微信监听规则</h2>
              <p className="text-xs text-slate-500 font-medium">设置自动回复触发的匹配条件</p>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-400" />
              <p className="text-sm font-medium">正在同步配置...</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* 监听关键词 */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-slate-700">
                  监听关键词
                  <span className="ml-2 text-[10px] font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">必填</span>
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    value={config.monitor_keyword}
                    onChange={(e) => handleKeywordChange(e.target.value)}
                    placeholder="输入要监听的关键词，如：客户"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all shadow-sm group-hover:border-blue-300"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none font-medium">
                    关键词
                  </div>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 pl-1">
                  <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                  系统将仅监控包含此关键词的联系人消息
                </p>
              </div>

              {/* 匹配模式 */}
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">
                  匹配模式
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { value: 'contains', label: '包含匹配', desc: '最宽松', icon: '🔍' },
                    { value: 'startswith', label: '开头匹配', desc: '常规', icon: '⬆️' },
                    { value: 'exact', label: '精确匹配', desc: '最严格', icon: '🎯' }
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`relative flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                        config.monitor_match_mode === option.value
                        ? 'bg-blue-50/50 border-blue-500 shadow-md shadow-blue-500/10'
                        : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="match_mode"
                        value={option.value}
                        checked={config.monitor_match_mode === option.value}
                        onChange={(e) => handleMatchModeChange(e.target.value as any)}
                        className="absolute opacity-0"
                      />
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg">{option.icon}</span>
                        {config.monitor_match_mode === option.value && (
                          <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm"></div>
                        )}
                      </div>
                      <span className={`text-sm font-bold ${config.monitor_match_mode === option.value ? 'text-blue-700' : 'text-slate-600'}`}>
                        {option.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium mt-1">{option.desc}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 示例说明 */}
              <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-200/60 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-10">
                   <Settings className="w-16 h-16" />
                </div>
                <h3 className="font-bold text-slate-700 mb-3 text-sm flex items-center gap-2">
                   <span className="w-1.5 h-4 bg-blue-500 rounded-full"></span>
                   当前规则预览
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm relative z-10">
                  <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-sm">
                    <span className="text-xs text-slate-400 block mb-1">当前配置</span>
                    <div className="font-mono text-slate-600 text-xs">
                       关键词: <span className="font-bold text-blue-600">"{config.monitor_keyword}"</span>
                       <br/>
                       模式: <span className="font-bold text-blue-600">{config.monitor_match_mode === 'contains' ? '包含匹配' : config.monitor_match_mode === 'startswith' ? '前缀匹配' : '精确匹配'}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 mb-2">匹配结果示例：</p>
                    <ul className="space-y-1.5">
                      {config.monitor_match_mode === 'contains' && (
                        <>
                          <li className="flex items-center gap-2 text-xs text-slate-600"><span className="text-emerald-500">✅</span> <span>{config.monitor_keyword}张三</span></li>
                          <li className="flex items-center gap-2 text-xs text-slate-600"><span className="text-emerald-500">✅</span> <span>VIP{config.monitor_keyword}</span></li>
                        </>
                      )}
                      {config.monitor_match_mode === 'startswith' && (
                        <>
                          <li className="flex items-center gap-2 text-xs text-slate-600"><span className="text-emerald-500">✅</span> <span>{config.monitor_keyword}张三</span></li>
                          <li className="flex items-center gap-2 text-xs text-slate-400"><span className="text-rose-400">❌</span> <span>VIP{config.monitor_keyword}</span></li>
                        </>
                      )}
                      {config.monitor_match_mode === 'exact' && (
                        <>
                           <li className="flex items-center gap-2 text-xs text-slate-600"><span className="text-emerald-500">✅</span> <span>{config.monitor_keyword}</span></li>
                           <li className="flex items-center gap-2 text-xs text-slate-400"><span className="text-rose-400">❌</span> <span>{config.monitor_keyword}张三</span></li>
                        </>
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {/* 消息提示 */}
              {message && (
                <div className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 border ${
                  message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
                  'bg-rose-50 border-rose-100 text-rose-800'
                }`}>
                   <div className={`p-1 rounded-full ${message.type === 'success' ? 'bg-emerald-100' : 'bg-rose-100'}`}>
                      {message.type === 'success' ? <div className="w-3 h-3 bg-emerald-500 rounded-full" /> : <div className="w-3 h-3 bg-rose-500 rounded-full" />}
                   </div>
                   <span className="text-sm font-bold">{message.text}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部操作 */}
        <div className="bg-slate-50/50 backdrop-blur-sm px-6 py-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={saveConfig}
              disabled={saving}
              className="flex items-center gap-2 px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none active:scale-95"
            >
              {saving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving ? '保存中...' : '保存规则'}
            </button>
        </div>
      </div>
    </div>
  );
};
