import React, { useState } from 'react';
import { apiFetch } from '../services/api';
import { Loader2, Key, Bell, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface FirstRunWizardProps {
  onComplete: () => void;
}

export const FirstRunWizard: React.FC<FirstRunWizardProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [apiKey, setApiKey] = useState('');
  const [keyword, setKeyword] = useState('客户');
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);

  const handleValidate = async () => {
    if (!apiKey) {
      setValidationError('请输入 API Key');
      return;
    }
    setIsValidating(true);
    setValidationError('');
    try {
      const response = await apiFetch('/api/ai/config/validate-api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: apiKey })
      });
      const data = await response.json();
      if (data.success) {
        setStep(3);
      } else {
        setValidationError(data.error || '验证失败，请检查 Key 是否有效');
      }
    } catch (error) {
      setValidationError('网络连接错误，请重试');
    } finally {
      setIsValidating(false);
    }
  };

  const handleInitialize = async () => {
    setIsInitializing(true);
    try {
      const response = await apiFetch('/api/ai/config/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: apiKey, monitor_keyword: keyword })
      });
      const data = await response.json();
      if (data.success) {
        setStep(4);
      } else {
        alert('初始化失败: ' + data.error);
      }
    } catch (error) {
      alert('网络连接错误');
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 transition-all duration-500">
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-slate-100 flex">
          <div
            className="h-full bg-blue-500 transition-all duration-700 ease-out"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="p-8">
          {step === 1 && (
            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                <ShieldCheck className="w-10 h-10 text-blue-500" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">欢迎使用联道 AI 助手</h1>
              <p className="text-slate-500 text-sm leading-relaxed px-4">
                这是您第一次运行本程序。为了确保所有 AI 回复和自动化功能正常工作，我们需要进行简单的几步配置。
              </p>
              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-200 active:scale-95 text-lg"
              >
                开始配置 🚀
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Key className="w-5 h-5 text-blue-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">配置个人 API Key</h2>
              </div>
              <p className="text-slate-500 text-sm">
                每个用户都使用自己专属的 API Key，确保数据隔离与安全。该 Key 将仅保存在您的本地。
              </p>

              <div className="space-y-4">
                <div className="relative group">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="请输入 sk-xxxxxxxx"
                    className={`w-full px-4 py-3.5 bg-slate-50 border-2 rounded-xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${validationError ? 'border-red-200 focus:border-red-400' : 'border-slate-100 focus:border-blue-400'
                      }`}
                  />
                  <div className="absolute right-4 top-3.5 text-slate-300 group-focus-within:text-blue-400 transition-colors">
                    <Key className="w-5 h-5" />
                  </div>
                </div>
                {validationError && (
                  <p className="text-red-500 text-xs px-1 font-medium animate-pulse">⚠️ {validationError}</p>
                )}

                <button
                  onClick={handleValidate}
                  disabled={isValidating || !apiKey}
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95"
                >
                  {isValidating ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> 正在调通服务器...</>
                  ) : (
                    "验证连接并下一步"
                  )}
                </button>
              </div>

              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                <p className="text-blue-800 text-[11px] leading-tight">
                  <b>安全提示：</b> 您的 API Key 在前端界面将永远被掩码隐藏 (sk-••••••)，任何人都无法直接查看。
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                  <Bell className="w-5 h-5 text-indigo-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">设置监听关键词</h2>
              </div>
              <p className="text-slate-500 text-sm leading-relaxed">
                只有昵称中<b>包含</b>该关键词的联系人消息才会被 AI 自动监听并处理。建议设置为“客户”。
              </p>

              <div className="space-y-4">
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border-2 border-slate-100 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100 transition-all">
                  <div className="px-3 text-slate-400 font-bold border-r-2 border-slate-200">关键词:</div>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="flex-1 bg-transparent py-2 px-2 outline-none font-medium"
                    placeholder="例如：客户"
                  />
                </div>

                <button
                  onClick={handleInitialize}
                  disabled={isInitializing}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-95 text-lg"
                >
                  {isInitializing ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> 正在接入 AI 环境...</>
                  ) : (
                    "保存并启动助手"
                  )}
                </button>
                <button
                  onClick={() => setStep(2)}
                  className="w-full py-2 text-slate-400 hover:text-slate-600 text-sm font-medium transition-colors"
                >
                  返回修改 API Key
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8 text-center animate-in zoom-in duration-500">
              <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-2 border-4 border-green-100 shadow-md">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">配置全部就绪！</h2>
                <p className="text-slate-500 text-sm px-6">
                  您已经完成了核心配置。现在可以进入仪表盘，开始享受 AI 辅助办公的便捷了。
                </p>
              </div>
              <button
                onClick={onComplete}
                className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-green-200 active:scale-95 text-lg"
              >
                立即进入工作台 🍀
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
