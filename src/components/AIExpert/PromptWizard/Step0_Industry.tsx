import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';
import { apiFetch } from '../../../services/api';
import { Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface Step0Props {
    config: PromptConfig;
    onUpdate: (updates: Partial<PromptConfig>) => void;
    onNext: () => void;
}

// 行业分类 - 按大类分组
const INDUSTRY_CATEGORIES = [
    {
        category: '💰 金融服务',
        industries: [
            { id: 'LoanBroker', name: '🏦 助贷/贷款中介', desc: '侧重资质审核、额度评估、放款时效、利率对比' },
            { id: 'BankWealth', name: '💳 银行理财', desc: '侧重产品收益、风险等级、资金安全、专业合规' },
            { id: 'Insurance', name: '🛡️ 保险经纪', desc: '侧重保障方案、理赔服务、性价比分析、家庭规划' },
            { id: 'Investment', name: '📈 投资咨询', desc: '侧重市场分析、风险评估、资产配置、长期规划' },
            { id: 'CreditCard', name: '💳 信用卡/支付', desc: '侧重权益介绍、额度提升、积分兑换、费用说明' },
        ]
    },
    {
        category: '🎓 教育培训',
        industries: [
            { id: 'K12Education', name: '📚 K12/学科辅导', desc: '侧重提分效果、师资力量、课程体系、家长沟通' },
            { id: 'VocationalTraining', name: '💼 职业技能培训', desc: '侧重就业前景、实操能力、证书含金量、学习周期' },
            { id: 'DegreeEducation', name: '🎓 学历提升', desc: '侧重报考条件、学历认证、学习方式、毕业时间' },
            { id: 'LanguageTraining', name: '🌍 语言/留学', desc: '侧重课程规划、考试技巧、留学申请、签证服务' },
            { id: 'InterestClass', name: '🎨 兴趣/素质教育', desc: '侧重孩子成长、兴趣培养、课程体验、师资展示' },
        ]
    },
    {
        category: '🏠 大宗消费',
        industries: [
            { id: 'RealEstate', name: '🏠 房产销售', desc: '侧重楼盘介绍、政策解读、预约看房、按揭咨询' },
            { id: 'AutoSales', name: '🚗 汽车销售', desc: '侧重车型对比、优惠政策、试驾预约、金融方案' },
            { id: 'HomeDecor', name: '🛋️ 家装/建材', desc: '侧重设计方案、材料品质、工期报价、案例展示' },
        ]
    },
    {
        category: '🛒 零售电商',
        industries: [
            { id: 'Ecommerce', name: '🛒 电商零售', desc: '侧重活动促销、发货查询、售后安抚、复购引导' },
            { id: 'B2B', name: '🏢 B2B/批发', desc: '侧重询价报价、资质确认、拿样寄送、账期协商' },
        ]
    },
    {
        category: '💇 生活服务',
        industries: [
            { id: 'BeautyHealth', name: '💆 美容/健康', desc: '侧重效果展示、项目推荐、会员权益、预约排期' },
            { id: 'FitnessGym', name: '🏋️ 健身/运动', desc: '侧重课程介绍、教练匹配、会员卡销售、体验邀约' },
            { id: 'LocalService', name: '🔧 本地生活服务', desc: '侧重上门服务、价格透明、预约便捷、售后保障' },
        ]
    },
    {
        category: '🌐 其他',
        industries: [
            { id: 'General', name: '🌐 通用/其他', desc: '通用场景，适用于不特定的业务模式' },
        ]
    }
];

// 扁平化行业列表（兼容旧逻辑）
const INDUSTRIES = INDUSTRY_CATEGORIES.flatMap(cat => cat.industries);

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
                body: JSON.stringify({
                    industry: industryName,
                    industry_id: industry  // 传递行业 ID 以支持模板加载
                })
            });

            const data = await response.json();

            if (data.success && data.config) {
                onUpdate({
                    ...data.config,
                    industry: industry, // 保持 ID
                    // 自动设置一个配置名称
                    name: config.name || `${industryName.split(' ')[1] || industry}专属助手`
                });

                // 根据是否使用模板显示不同提示
                if (data.from_template) {
                    alert('✨ 已加载金牌模板！您可以在后续步骤中查看和调整。');
                } else {
                    alert('✨ 配置已自动生成！请点击下一步查看详情。');
                }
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

            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {INDUSTRY_CATEGORIES.map((category) => (
                    <div key={category.category} className="space-y-2">
                        <h3 className="text-sm font-semibold text-gray-700 sticky top-0 bg-white py-1">
                            {category.category}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {category.industries.map((item) => (
                                <div
                                    key={item.id}
                                    onClick={() => handleSelect(item.id)}
                                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${industry === item.id
                                        ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-200 ring-offset-1'
                                        : 'border-gray-200 hover:border-blue-300'
                                        }`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className={`font-medium text-sm mb-0.5 ${industry === item.id ? 'text-blue-700' : 'text-gray-800'}`}>
                                                {item.name}
                                            </h4>
                                            <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                                        </div>
                                        {industry === item.id && (
                                            <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 ml-2">
                                                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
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
