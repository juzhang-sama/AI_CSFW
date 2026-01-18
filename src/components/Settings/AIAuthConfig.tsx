import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Loader2, Key, Bell, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export const AIAuthConfig: React.FC = () => {
    const [apiKey, setApiKey] = useState('');
    const [maskedKey, setMaskedKey] = useState('');
    const [keyword, setKeyword] = useState('客户');
    const [dailyBudget, setDailyBudget] = useState(10.0);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [validating, setValidating] = useState(false);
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

    const handleValidate = async () => {
        if (!apiKey) {
            setMessage({ type: 'error', text: '请输入新的 API Key 后再试' });
            return;
        }
        setValidating(true);
        setMessage(null);
        try {
            const response = await apiFetch('/api/ai/config/validate-api-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ api_key: apiKey })
            });
            const data = await response.json();
            if (data.success) {
                setMessage({ type: 'success', text: 'API 连接通过验证！' });
            } else {
                setMessage({ type: 'error', text: data.error || '验证失败' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: '网络请求失败' });
        } finally {
            setValidating(false);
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
            {/* API Key Section */}
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                    <Key className="w-5 h-5 text-slate-500" />
                    <h3 className="font-bold text-slate-800">API 安全配置</h3>
                </div>
                <div className="p-6 space-y-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">当前 API Key (掩码状态)</label>
                            <div className="px-4 py-3 bg-slate-50 text-slate-400 font-mono rounded-xl border border-slate-100">
                                {maskedKey || '未配置'}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">更新 API Key</label>
                            <div className="flex gap-2">
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="输入新 Key 以覆盖旧配置 (sk-xxxx)"
                                    className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                />
                                <button
                                    onClick={handleValidate}
                                    disabled={validating || !apiKey}
                                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-colors flex items-center gap-2"
                                >
                                    {validating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                                    验证连通性
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* General Config Section */}
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-slate-500" />
                    <h3 className="font-bold text-slate-800">监听与预算控制</h3>
                </div>
                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">监听关键词</label>
                            <input
                                type="text"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                            />
                            <p className="mt-2 text-xs text-slate-400 italic">只有微信昵称包含此词的联系人才会被监控</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">单日预算限制 (元)</label>
                            <div className="relative">
                                <span className="absolute left-4 top-2.5 text-gray-400">¥</span>
                                <input
                                    type="number"
                                    value={dailyBudget}
                                    onChange={(e) => setDailyBudget(parseFloat(e.target.value))}
                                    className="w-full pl-8 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                />
                            </div>
                            <p className="mt-2 text-xs text-slate-400 italic">防止异常情况导致意外的高额支出</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Message Feedback */}
            {message && (
                <div className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${message.type === 'success' ? 'bg-green-50 border border-green-100 text-green-800' : 'bg-red-50 border border-red-100 text-red-800'
                    }`}>
                    {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <span className="text-sm font-medium">{message.text}</span>
                </div>
            )}

            {/* Footer Actions */}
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
