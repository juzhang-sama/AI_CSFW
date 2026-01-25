import { useState, useEffect } from 'react';
import MessageCenter from '../components/MessageCenter';
import { Settings, AlertCircle, CheckCircle, Brain } from 'lucide-react';
import { apiFetch } from '../services/api';

const Dashboard = () => {
    const [monitorKeyword, setMonitorKeyword] = useState('客户');
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // 加载配置
    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const response = await apiFetch('/api/ai/config');
                const data = await response.json();
                if (data.monitor_keyword) {
                    setMonitorKeyword(data.monitor_keyword);
                }
            } catch (error) {
                console.error('Failed to load config:', error);
            }
        };

        fetchConfig();
    }, []);

    // 保存配置
    const handleSave = async () => {
        setSaving(true);
        setMessage(null);

        try {
            const response = await apiFetch('/api/ai/config', {
                method: 'PUT',
                body: JSON.stringify({
                    monitor_keyword: monitorKeyword
                })
            });

            const data = await response.json();

            if (data.success) {
                setMessage({ type: 'success', text: '保存成功！请重启后端服务以生效。' });
                setIsEditing(false);
            } else {
                setMessage({ type: 'error', text: data.error || '保存失败' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: '网络错误，请检查后端服务' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* 顶层概览卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/60 hover:shadow-md transition-shadow duration-300">
                    <div className="flex items-center space-x-3 mb-4">
                        <div className="p-2 bg-blue-50 rounded-lg">
                            <Settings className="w-5 h-5 text-blue-600" />
                        </div>
                        <h3 className="font-bold text-slate-800 tracking-tight">智能引擎状态</h3>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500 font-medium">当前监听关键词</span>
                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <div className="flex items-center space-x-1 animate-in fade-in slide-in-from-right-2 duration-300">
                                    <input
                                        type="text"
                                        value={monitorKeyword}
                                        onChange={(e) => setMonitorKeyword(e.target.value)}
                                        className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm w-32 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                        placeholder="关键词"
                                    />
                                    <button
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                                    >
                                        <CheckCircle className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
                                    >
                                        <AlertCircle className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center space-x-2 group">
                                    <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full font-bold text-sm border border-blue-100">
                                        {monitorKeyword}
                                    </span>
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-slate-400 hover:text-blue-600"
                                    >
                                        <Settings className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 消息提示 */}
                    {message && (
                        <div className={`mt-4 p-3 rounded-xl flex items-center space-x-3 text-xs leading-relaxed animate-in zoom-in-95 duration-300 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                            }`}>
                            {message.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                            <span className="font-medium">{message.text}</span>
                        </div>
                    )}
                </div>

                <div className="md:col-span-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 shadow-xl shadow-blue-500/20 text-white relative overflow-hidden">
                    <div className="relative z-10">
                        <h3 className="text-lg font-bold mb-1 tracking-tight">欢迎回来，Admin</h3>
                        <p className="text-blue-100 text-sm font-medium opacity-80">您的智能副驾驶已就绪，正在实时分析客户意图。</p>
                        <div className="mt-4 flex items-center space-x-4">
                            <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-xs font-bold border border-white/10">
                                实时监控中
                            </div>
                            <div className="px-3 py-1 bg-emerald-500/20 backdrop-blur-md rounded-lg text-xs font-bold border border-emerald-500/20 text-emerald-300">
                                系统稳定
                            </div>
                        </div>
                    </div>
                    {/* 装饰图标 */}
                    <Brain className="absolute -right-4 -bottom-4 w-32 h-32 text-white/10 rotate-12" />
                </div>
            </div>

            {/* 会话区域 */}
            <div className="w-full bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">最新会话</h3>
                    <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Live Updates</span>
                    </div>
                </div>
                <div className="p-0">
                    <MessageCenter />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
