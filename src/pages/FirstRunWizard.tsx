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
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景效果 */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[60%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[50%] bg-violet-600/20 rounded-full blur-[100px] animate-pulse delay-1000"></div>
      <div className="absolute top-[30%] right-[20%] w-[20%] h-[30%] bg-blue-500/10 rounded-full blur-[80px]"></div>

      <div className="max-w-md w-full bg-white/10 backdrop-blur-2xl rounded-[32px] shadow-2xl overflow-hidden border border-white/20 transition-all duration-500 relative z-10">
        {/* 进度条 */}
        <div className="h-1 w-full bg-white/10 flex">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out shadow-lg shadow-indigo-500/50"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="p-8">
          {step === 1 && (
            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-500/30 relative">
                <div className="absolute inset-0 rounded-2xl bg-white/20 animate-pulse"></div>
                <ShieldCheck className="w-10 h-10 text-white relative z-10" />
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">欢迎使用 Helper-AI助手</h1>
              <p className="text-slate-300 text-sm leading-relaxed px-4">
                这是您第一次运行本程序。为了确保所有 AI 回复和自动化功能正常工作，我们需要进行简单的几步配置。
              </p>
              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/30 active:scale-95 text-lg hover:-translate-y-0.5"
              >
                开始配置 🚀
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/30">
                  <Key className="w-5 h-5 text-indigo-400" />
                </div>
                <h2 className="text-xl font-bold text-white">配置个人 API Key</h2>
              </div>
              <p className="text-slate-400 text-sm">
                每个用户都使用自己专属的 API Key，确保数据隔离与安全。该 Key 将仅保存在您的本地。
              </p>

              <div className="space-y-4">
                <div className="relative group">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="请输入 sk-xxxxxxxx"
                    className={`w-full px-4 py-3.5 bg-white/5 border-2 rounded-xl focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all text-white placeholder-slate-500 ${validationError ? 'border-rose-500/50 focus:border-rose-400' : 'border-white/10 focus:border-indigo-400'
                      }`}
                  />
                  <div className="absolute right-4 top-3.5 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                    <Key className="w-5 h-5" />
                  </div>
                </div>
                {validationError && (
                  <p className="text-rose-400 text-xs px-1 font-medium animate-pulse">⚠️ {validationError}</p>
                )}

                <button
                  onClick={handleValidate}
                  disabled={isValidating || !apiKey}
                  className="w-full py-3.5 bg-white text-slate-900 hover:bg-slate-100 disabled:bg-white/10 disabled:text-slate-500 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95"
                >
                  {isValidating ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> 正在调通服务器...</>
                  ) : (
                    "验证连接并下一步"
                  )}
                </button>
              </div>

              <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                <p className="text-indigo-300 text-[11px] leading-tight">
                  <b>安全提示：</b> 您的 API Key 在前端界面将永远被掩码隐藏 (sk-••••••)，任何人都无法直接查看。
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-violet-500/20 rounded-xl flex items-center justify-center border border-violet-500/30">
                  <Bell className="w-5 h-5 text-violet-400" />
                </div>
                <h2 className="text-xl font-bold text-white">设置监听关键词</h2>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                只有昵称中<b className="text-white">包含</b>该关键词的联系人消息才会被 AI 自动监听并处理。建议设置为"客户"。
              </p>

              <div className="space-y-4">
                <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl border-2 border-white/10 focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-500/20 transition-all">
                  <div className="px-3 text-slate-500 font-bold border-r-2 border-white/10">关键词:</div>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="flex-1 bg-transparent py-2 px-2 outline-none font-medium text-white placeholder-slate-500"
                    placeholder="例如：客户"
                  />
                </div>

                <button
                  onClick={handleInitialize}
                  disabled={isInitializing}
                  className="w-full py-3.5 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-400 hover:to-purple-400 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-500/30 active:scale-95 text-lg hover:-translate-y-0.5"
                >
                  {isInitializing ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> 正在接入 AI 环境...</>
                  ) : (
                    "保存并启动助手"
                  )}
                </button>
                <button
                  onClick={() => setStep(2)}
                  className="w-full py-2 text-slate-500 hover:text-white text-sm font-medium transition-colors"
                >
                  返回修改 API Key
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8 text-center animate-in zoom-in duration-500">
              <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center mx-auto mb-2 shadow-xl shadow-emerald-500/30 relative">
                <div className="absolute inset-0 rounded-full bg-white/20 animate-ping"></div>
                <CheckCircle2 className="w-12 h-12 text-white relative z-10" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white mb-2">配置全部就绪！</h2>
                <p className="text-slate-400 text-sm px-6">
                  您已经完成了核心配置。现在可以进入仪表盘，开始享受 AI 辅助办公的便捷了。
                </p>
              </div>
              <button
                onClick={onComplete}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/30 active:scale-95 text-lg hover:-translate-y-0.5"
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
