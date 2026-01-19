import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';
import { apiFetch } from '../../../services/api';
import { Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface Step0Props {
    config: PromptConfig;
    onUpdate: (updates: Partial<PromptConfig>) => void;
    onNext: () => void;
}

const INDUSTRIES = [
    { id: 'Ecommerce', name: '🛒 电商/零售', desc: '侧重活动促销、发货查询、售后安抚' },
    { id: 'B2B', name: '🏢 B2B/批发', desc: '侧重询价报价、资质确认、拿样寄送' },
    { id: 'RealEstate', name: '🏠 房产/汽车', desc: '侧重高客单价、预约看房/试驾、线下引流' },
    { id: 'Education', name: '🎓 教育/培训', desc: '侧重课程咨询、试听邀约、成长规划' },
    { id: 'Financial', name: '💰 金融/保险', desc: '侧重专业信任、风险评估、收益测算' },
    { id: 'Service', name: '💇 生活服务', desc: '侧重美容/健身、预约排期、会员卡与充值' },
    { id: 'General', name: '🌐 通用/其他', desc: '通用场景，适用于不特定的业务模式' }
];

export const Step0_Industry: React.FC<Step0Props> = ({
    config,
    onUpdate,
    onNext
}) => {
    const [industry, setIndustry] = useState(config.industry || 'General');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSelect = (id: string) => {
        setIndustry(id);
        onUpdate({ industry: id });
    };

    const handleNext = () => {
        onNext();
    };

    const handleAutoGenerate = async () => {
        if (!industry || industry === 'General') {
            alert('请先选择一个具体的行业');
            return;
        }

        if (!confirm('AI 自动生成将会覆盖您当前已填写的内容（角色定义、业务逻辑、预设问答等）。确定要继续吗？')) {
            return;
        }

        setIsGenerating(true);
        setError(null);

        try {
            // 获取行业名称
            const industryName = INDUSTRIES.find(i => i.id === industry)?.name || industry;

            const response = await apiFetch('/api/ai/generate-config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ industry: industryName })
            });

            const data = await response.json();

            if (data.success && data.config) {
                onUpdate({
                    ...data.config,
                    industry: industry, // 保持 ID
                    // 自动设置一个配置名称
                    name: config.name || `${industryName.split(' ')[1] || industry}专属助手`
                });
                alert('✨ 配置已自动生成！请点击下一步查看详情。');
                onNext(); // 自动跳转
            } else {
                setError(data.error || '生成失败，请重试');
            }
        } catch (e) {
            console.error(e);
            setError('网络请求失败，请检查后端服务');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                    <span className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">1</span>
                    选择所属行业
                </h2>
                <p className="text-gray-600 text-sm">我们要为您的 AI 助手“加冕”。系统将根据行业背景，自动调整对话风格和业务逻辑。</p>
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 text-sm border border-red-100">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {INDUSTRIES.map((item) => (
                    <div
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${industry === item.id
                            ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-200 ring-offset-1'
                            : 'border-gray-200 hover:border-blue-300'
                            }`}
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className={`font-bold mb-1 ${industry === item.id ? 'text-blue-700' : 'text-gray-800'}`}>
                                    {item.name}
                                </h3>
                                <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                            </div>
                            {industry === item.id && (
                                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-5 border border-indigo-100">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-white rounded-lg shadow-sm text-indigo-600">
                        <Sparkles className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="flex-1">
                        <h4 className="font-bold text-indigo-900 mb-1">DeepSeek 智能一键配置</h4>
                        <p className="text-xs text-indigo-700 mb-4 opacity-80">
                            不想手动填资料？选中行业后，点击下方按钮，DeepSeek 将利用千万级行业知识，为您自动生成全套金牌话术和业务逻辑。
                        </p>
                        <button
                            onClick={handleAutoGenerate}
                            disabled={isGenerating}
                            className={`flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200 ${isGenerating ? 'opacity-75 cursor-wait' : ''
                                }`}
                        >
                            {isGenerating ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    AI 正在思考设计中...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    一键生成 {industry !== 'General' ? INDUSTRIES.find(i => i.id === industry)?.name : ''} 配置
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                    onClick={handleNext}
                    className="px-6 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                    跳过生成，手动配置 &rarr;
                </button>
            </div>
        </div>
    );
};
