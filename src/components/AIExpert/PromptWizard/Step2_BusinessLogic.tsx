import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';
import { SimpleMarkdown } from '../../ui/SimpleMarkdown';

interface Step2Props {
  config: PromptConfig;
  onUpdate: (updates: Partial<PromptConfig>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const Step2_BusinessLogic: React.FC<Step2Props> = ({
  config,
  onUpdate,
  onNext,
  onPrev
}) => {
  const [businessLogic, setBusinessLogic] = useState(config.business_logic);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');

  const handleNext = () => {
    onUpdate({
      business_logic: businessLogic.trim()
    });
    onNext();
  };

  const presetGoals = [
    { id: 'get_phone', label: '获取电话号码', icon: '📞' },
    { id: 'collect_info', label: '收集资料', icon: '📝' },
    { id: 'close_deal', label: '促成交易', icon: '💰' },
    { id: 'repurchase', label: '促进复购', icon: '🔄' },
    { id: 'referral', label: '转介绍', icon: '🌟' }
  ];

  const handlePresetClick = (goal: string) => {
    const currentText = businessLogic;
    const newText = currentText
      ? `${currentText}\n- ${goal}`
      : `主要目标：\n- ${goal}`;
    setBusinessLogic(newText);
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">3</span>
          业务逻辑
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">为 AI 植入销售思维，明确沟通目的与转化路径。</p>
      </div>

      <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm space-y-8">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-3">
            快速植入目标
            <span className="text-xs font-normal text-slate-400 ml-2">点击图标即可添加到策略中</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {presetGoals.map((goal) => (
              <button
                key={goal.id}
                onClick={() => handlePresetClick(goal.label)}
                className="group flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300"
              >
                <span className="text-2xl mb-2 filter drop-shadow-sm group-hover:scale-110 transition-transform">{goal.icon}</span>
                <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">{goal.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-bold text-slate-700">核心业务逻辑与策略</label>
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('edit')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  viewMode === 'edit'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                ✏️ 编辑
              </button>
              <button
                onClick={() => setViewMode('preview')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  viewMode === 'preview'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                👁️ 预览
              </button>
            </div>
          </div>

          {viewMode === 'edit' ? (
            <div className="relative">
              <textarea
                  value={businessLogic}
                  onChange={(e) => setBusinessLogic(e.target.value)}
                  placeholder="例如：\n## 初步接触\n- 建立信任，询问客户核心诉求\n\n## 需求分析\n- 根据客户描述，匹配合适的产品套餐"
                  rows={8}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-slate-800 placeholder:text-slate-400 resize-none leading-relaxed"
              />
              <div className="absolute bottom-4 right-4 text-xs font-bold text-slate-300 bg-white px-2 py-1 rounded-lg border border-slate-100">
                  支持 Markdown
              </div>
            </div>
          ) : (
            <div className="w-full min-h-[200px] px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl">
              {businessLogic.trim() ? (
                <SimpleMarkdown content={businessLogic} />
              ) : (
                <p className="text-sm text-slate-400 font-medium">暂无内容，请切换到编辑模式输入</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-100/40 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <h3 className="font-bold text-emerald-900 mb-3 text-sm flex items-center gap-2 relative z-10">
            <span className="text-lg">🧠</span>
            高转化策略建议
        </h3>
        <ul className="text-xs text-emerald-800/80 space-y-2 relative z-10 font-medium ml-1">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></span>
            明确阶段目标：不仅要回答问题，更要引导进入下一个销售环节
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></span>
            定义优先级：例如“优先获取联系方式，其次才是详细报价”
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5"></span>
            设计挽留话术：当客户表示“再看看”时，AI 应如何应对？
          </li>
        </ul>
      </div>

      <div className="flex justify-between pt-4 border-t border-slate-100">
        <button
          onClick={onPrev}
          className="px-6 py-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all text-sm font-bold"
        >
          上一步
        </button>
        <button
          onClick={handleNext}
          className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all text-sm font-bold flex items-center gap-2"
        >
          下一步
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </div>
  );
};

