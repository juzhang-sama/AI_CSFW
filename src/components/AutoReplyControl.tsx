import React, { useEffect, useState } from 'react';
import { Bot, Zap, Clock, User } from 'lucide-react';
import { getAIExperts } from '../services/api';

export type ReplyStyle = 'aggressive' | 'conservative' | 'professional';

export interface AutoReplyConfig {
    enabled: boolean;
    replyStyle: ReplyStyle;
    selectedExpertId: number | null;
    debounceSeconds: number;
}

interface AIExpert {
    id: number;
    name: string;
    is_active: number;
    is_default?: number;  // 添加 is_default 属性
}

interface AutoReplyControlProps {
    config: AutoReplyConfig;
    onChange: (config: AutoReplyConfig) => void;
}

const styleOptions: { value: ReplyStyle; label: string; description: string }[] = [
    { value: 'aggressive', label: '进取型', description: '积极主动，推动成交' },
    { value: 'conservative', label: '保守型', description: '稳妥谨慎，降低风险' },
    { value: 'professional', label: '专业型', description: '专业客观，建立信任' },
];

const debounceOptions = [
    { value: 3, label: '3秒' },
    { value: 5, label: '5秒' },
    { value: 8, label: '8秒' },
    { value: 10, label: '10秒' },
];

export const AutoReplyControl: React.FC<AutoReplyControlProps> = ({ config, onChange }) => {
    const [aiExperts, setAiExperts] = useState<AIExpert[]>([]);

    // 加载 AI 专家列表
    useEffect(() => {
        const fetchExperts = async () => {
            try {
                const data = await getAIExperts() as { success?: boolean; prompts?: AIExpert[] };
                const experts = data.prompts || [];
                if (Array.isArray(experts)) {
                    setAiExperts(experts);
                    // 如果没有选择专家，优先选择默认专家，其次选择激活的或第一个
                    if (!config.selectedExpertId && experts.length > 0) {
                        const defaultExpert = experts.find((e: AIExpert) => e.is_default === 1);
                        const activeExpert = experts.find((e: AIExpert) => e.is_active === 1);
                        onChange({
                            ...config,
                            selectedExpertId: defaultExpert ? defaultExpert.id :
                                            (activeExpert ? activeExpert.id : experts[0].id)
                        });
                    }
                }
            } catch (error) {
                console.error('Failed to load AI experts:', error);
            }
        };
        fetchExperts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleToggle = (enabled: boolean) => {
        onChange({ ...config, enabled });
    };

    const handleStyleChange = (replyStyle: ReplyStyle) => {
        onChange({ ...config, replyStyle });
    };

    const handleExpertChange = (expertId: number | null) => {
        onChange({ ...config, selectedExpertId: expertId });
    };

    const handleDebounceChange = (seconds: number) => {
        onChange({ ...config, debounceSeconds: seconds });
    };

    // 注释掉未使用的变量
    // const selectedExpert = aiExperts.find(e => e.id === config.selectedExpertId);
    // const currentStyleLabel = styleOptions.find(s => s.value === config.replyStyle)?.label || '专业型';

    return (
        <div className="bg-white/60 backdrop-blur-xl rounded-2xl border border-white/60 shadow-lg shadow-slate-200/50 px-5 py-3 relative overflow-hidden">
            {/* 背景装饰 */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-100/50 to-violet-100/50 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

            {/* 单行紧凑布局 */}
            <div className="flex items-center justify-between gap-4 relative z-10">
                {/* 左侧：标题和状态 */}
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg transition-all ${config.enabled ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                            <Bot className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-700">自动回复</span>
                            <div className={`text-[9px] font-bold uppercase tracking-wider ${config.enabled ? 'text-emerald-500' : 'text-slate-400'}`}>
                                {config.enabled ? '● 已启用' : '○ 待机中'}
                            </div>
                        </div>
                    </div>

                    {/* 模式切换 */}
                    <div className="flex bg-slate-100 rounded-xl p-1 shadow-inner">
                        <button
                            onClick={() => handleToggle(false)}
                            className={`px-4 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                                !config.enabled
                                    ? 'bg-white text-slate-700 shadow-sm'
                                    : 'text-slate-400 hover:text-slate-600'
                            }`}
                        >
                            手动
                        </button>
                        <button
                            onClick={() => handleToggle(true)}
                            className={`px-4 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                                config.enabled
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30'
                                    : 'text-slate-400 hover:text-slate-600'
                            }`}
                        >
                            自动
                        </button>
                    </div>
                </div>

                {/* 右侧：配置选项（仅自动模式显示） */}
                {config.enabled && (
                    <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-2 duration-300">
                        {/* AI 专家 */}
                        <div className="flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-sm">
                            <User className="w-3.5 h-3.5 text-indigo-500" />
                            <select
                                value={config.selectedExpertId || ''}
                                onChange={(e) => handleExpertChange(e.target.value ? Number(e.target.value) : null)}
                                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none min-w-[100px] cursor-pointer"
                            >
                                {aiExperts.map((expert) => (
                                    <option key={expert.id} value={expert.id}>
                                        {expert.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 回复风格 */}
                        <div className="flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-sm">
                            <Zap className="w-3.5 h-3.5 text-amber-500" />
                            <select
                                value={config.replyStyle}
                                onChange={(e) => handleStyleChange(e.target.value as ReplyStyle)}
                                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                            >
                                {styleOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 等待时间 */}
                        <div className="flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-sm">
                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                            <select
                                value={config.debounceSeconds || 5}
                                onChange={(e) => handleDebounceChange(Number(e.target.value))}
                                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                            >
                                {debounceOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {/* 手动模式时显示简要信息 */}
                {!config.enabled && (
                    <span className="text-xs text-slate-400 font-medium">启用自动模式，让 AI 自动处理客户消息</span>
                )}
            </div>
        </div>
    );
};

export default AutoReplyControl;

