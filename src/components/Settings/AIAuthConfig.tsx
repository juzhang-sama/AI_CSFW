import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Loader2, Key, Bell, CheckCircle2, AlertCircle, Shield } from 'lucide-react';

export const AIAuthConfig: React.FC = () => {
    const [apiKey, setApiKey] = useState('');
    const [maskedKey, setMaskedKey] = useState('');
    const [keyword, setKeyword] = useState('客户');
    const [dailyBudget, setDailyBudget] = useState(10.0);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const response = await apiFetch('/api/ai/config');
            const data = await response.json();
            if (data.success && data.config) {
                setMaskedKey(data.config.deepseek_api_key || '');
                setKeyword(data.config.monitor_keyword || '客户');
                setDailyBudget(data.config.daily_budget || 10.0);
            }
        } catch (error) {
            console.error('Failed to fetch config:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            const updateData: any = {
                monitor_keyword: keyword,
                daily_budget: dailyBudget
            };
            if (apiKey) {
                updateData.deepseek_api_key = apiKey;
            }

            const response = await apiFetch('/api/ai/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updateData)
            });
            const data = await response.json();
            if (data.success) {
                setMessage({ type: 'success', text: '配置已成功保存' });
                if (apiKey) {
                    fetchConfig(); // Refresh masked key
                    setApiKey('');
                }
            } else {
                setMessage({ type: 'error', text: data.error || '保存失败' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: '保存失败，请检查连接' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
    );

    return (
        <div className="max-w-2xl space-y-8">
            {/* API 密钥配置 */}
            <div className="bg-white/60 backdrop-blur-sm border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300">
                <div className="bg-gradient-to-r from-slate-50 to-white px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                    <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                        <Key className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">API 连接状态</h3>
                        <p className="text-xs text-slate-400 font-medium">DeepSeek 大模型接口</p>
                    </div>
                    <div className="ml-auto px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold flex items-center gap-1.5 border border-emerald-100">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                        已连接
                    </div>
                </div>
                <div className="p-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">当前 API Key</label>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 px-4 py-3 bg-slate-50 text-slate-500 font-mono rounded-xl border border-slate-200/60 flex items-center justify-between group/key">
                                    <span>{maskedKey || '未配置'}</span>
                                    <span className="text-[10px] text-slate-300 border border-slate-200 rounded px-1.5 py-0.5">已隐藏</span>
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-slate-400 flex items-center gap-1">
                                <Shield className="w-3 h-3" />
                                密钥已加密存储，仅在需要时调用
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 通用配置 */}
            <div className="bg-white/60 backdrop-blur-sm border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300">
                <div className="bg-gradient-to-r from-slate-50 to-white px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800">预算与安全</h3>
                        <p className="text-xs text-slate-400 font-medium">预算与安全控制</p>
                    </div>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-slate-700">监听关键词</label>
                            <input
                                type="text"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm font-medium"
                            />
                            <p className="text-xs text-slate-400 italic">只有微信昵称包含此词的联系人才会被监控</p>
                        </div>
                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-slate-700">单日预算限制</label>
                            <div className="relative">
                                <span className="absolute left-4 top-3 text-slate-400 font-bold">¥</span>
                                <input
                                    type="number"
                                    value={dailyBudget}
                                    onChange={(e) => setDailyBudget(parseFloat(e.target.value))}
                                    className="w-full pl-8 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm font-bold text-slate-700"
                                />
                            </div>
                            <p className="text-xs text-slate-400 italic">防止异常情况导致意外的高额支出</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 消息反馈 */}
            {message && (
                <div className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${message.type === 'success' ? 'bg-green-50 border border-green-100 text-green-800' : 'bg-red-50 border border-red-100 text-red-800'
                    }`}>
                    {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <span className="text-sm font-medium">{message.text}</span>
                </div>
            )}

            {/* 底部操作 */}
            <div className="flex justify-end pt-4">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-100 active:scale-95 flex items-center gap-2"
                >
                    {saving && <Loader2 className="w-5 h-5 animate-spin" />}
                    立即应用并保存配置
                </button>
            </div>
        </div>
    );
};
