import { useState, useEffect } from 'react';
import MessageCenter from '../components/MessageCenter';
import { Settings, AlertCircle, CheckCircle, Brain, X } from 'lucide-react';
import { apiFetch } from '../services/api';

const Dashboard = () => {
    const [monitorKeyword, setMonitorKeyword] = useState('客户');
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [displayName, setDisplayName] = useState('用户');

    // 加载用户显示名称
    useEffect(() => {
        const storedName = localStorage.getItem('user_display_name');
        if (storedName) {
            setDisplayName(storedName);
        }
    }, []);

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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* 状态监控卡片 */}
                <div className="bg-white rounded-[20px] p-6 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] border border-slate-100 relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -mr-8 -mt-8 opacity-50 group-hover:scale-110 transition-transform duration-500"></div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-blue-50 rounded-2xl group-hover:bg-blue-100 transition-colors">
                                <Settings className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-lg">引擎状态</h3>
                                <p className="text-xs text-slate-400 font-medium">监控状态</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 bg-slate-50/80 rounded-xl border border-slate-100">
                                <span className="text-sm text-slate-500 font-medium">当前监听</span>
                                <div className="flex items-center">
                                    {isEditing ? (
                                        <div className="flex items-center gap-1 animate-in fade-in slide-in-from-right-2 duration-300">
                                            <input
                                                type="text"
                                                value={monitorKeyword}
                                                onChange={(e) => setMonitorKeyword(e.target.value)}
                                                className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm w-28 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white"
                                                placeholder="关键词"
                                                autoFocus
                                            />
                                            <button
                                                onClick={handleSave}
                                                disabled={saving}
                                                className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md disabled:opacity-50"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => setIsEditing(false)}
                                                className="p-1.5 bg-white text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 group/edit cursor-pointer" onClick={() => setIsEditing(true)}>
                                            <span className="px-3 py-1 bg-white text-blue-700 rounded-lg font-bold text-sm border border-blue-100 shadow-sm group-hover/edit:border-blue-300 transition-colors">
                                                {monitorKeyword}
                                            </span>
                                            <Settings className="w-3.5 h-3.5 text-slate-300 group-hover/edit:text-blue-500 transition-colors" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 消息提示 */}
                    {message && (
                        <div className={`absolute bottom-4 left-6 right-6 p-3 rounded-xl flex items-center gap-3 text-xs shadow-lg backdrop-blur-md animate-in slide-in-from-bottom-2 ${
                            message.type === 'success'
                            ? 'bg-emerald-50/90 text-emerald-700 border border-emerald-100'
                            : 'bg-rose-50/90 text-rose-700 border border-rose-100'
                        }`}>
                            {message.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                            <span className="font-medium">{message.text}</span>
                        </div>
                    )}
                </div>

                {/* 欢迎卡片 - 极光风格 */}
                <div className="md:col-span-2 rounded-[20px] p-8 text-white relative overflow-hidden shadow-[0_10px_40px_-10px_rgba(37,99,235,0.4)] group">
                    {/* 动态背景 */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700"></div>
                    <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-white/10 blur-[80px] rounded-full translate-x-1/3 -translate-y-1/3 group-hover:translate-y-0 transition-transform duration-1000"></div>
                    <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-blue-400/20 blur-[60px] rounded-full -translate-x-1/3 translate-y-1/3"></div>

                    {/* 网格纹理 - 使用本地 Base64 替换外部 SVG 以防止超时 */}
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMjAwIDIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZmlsdGVyIGlkPSJub2lzZUZpbHRlciI+PGZlVHVyYnVsZW5jZSB0eXBlPSJmcmFjdGFsTm9pc2UiIGJhc2VGcmVxdWVuY3k9IjAuNjUiIG51bU9jdGF2ZXM9IjMiIHN0aXRjaFRpbGVzPSJzdGl0Y2giLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjbm9pc2VGaWx0ZXIpIiBvcGFjaXR5PSIxIi8+PC9zdmc+')] opacity-10 mix-blend-soft-light"></div>

                    <div className="relative z-10 flex flex-col justify-between h-full">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-wider shadow-inner">
                                    AI 助手已激活
                                </span>
                            </div>
                            <h3 className="text-2xl font-bold tracking-tight mb-2">欢迎回来，{displayName}</h3>
                            <p className="text-blue-100 text-sm font-medium opacity-90 max-w-lg leading-relaxed">
                                您的智能销售助手正在全天候运行。DeepSeek 模型已就绪，正在实时分析客户意图并生成专业回复。
                            </p>
                        </div>

                        <div className="mt-8 flex items-center gap-4">
                            <div className="flex items-center gap-3 px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl border border-white/10 hover:bg-white/20 transition-colors cursor-default">
                                <div className="relative">
                                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-ping absolute inset-0 opacity-75"></div>
                                    <div className="w-2 h-2 bg-emerald-400 rounded-full relative"></div>
                                </div>
                                <span className="text-xs font-bold">实时监控中</span>
                            </div>
                            <div className="h-4 w-px bg-white/20"></div>
                            <div className="flex -space-x-2">
                                {[1,2,3].map(i => (
                                    <div key={i} className="w-8 h-8 rounded-full border-2 border-indigo-500 bg-indigo-400/30 backdrop-blur-sm flex items-center justify-center text-[10px] font-bold">
                                        AI
                                    </div>
                                ))}
                            </div>
                            <span className="text-xs text-blue-100/80 font-medium">3 个 AI 专家在线</span>
                        </div>
                    </div>

                    {/* 3D 装饰图标 */}
                    <Brain className="absolute -right-6 -bottom-8 w-48 h-48 text-white opacity-[0.08] rotate-12 group-hover:rotate-[15deg] group-hover:scale-105 transition-all duration-700" />
                </div>
            </div>

            {/* 会话区域 */}
            <div className="w-full bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">最新会话</h3>
                    <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">实时更新</span>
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
