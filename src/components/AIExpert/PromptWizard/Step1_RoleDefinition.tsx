import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';

interface Step1Props {
  config: PromptConfig;
  onUpdate: (updates: Partial<PromptConfig>) => void;
  onNext: () => void;
}

export const Step1_RoleDefinition: React.FC<Step1Props> = ({
  config,
  onUpdate,
  onNext
}) => {
  const [name, setName] = useState(config.name);
  const [roleDefinition, setRoleDefinition] = useState(config.role_definition);

  const handleNext = () => {
    if (!name.trim()) {
      alert('请输入配置名称');
      return;
    }
    
    onUpdate({
      name: name.trim(),
      role_definition: roleDefinition.trim()
    });
    onNext();
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">2</span>
          角色定义
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">打造有血有肉的数字员工，赋予其独特的身份标识。</p>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            配置名称 <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：医美行业-资深顾问小王"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder:text-slate-400"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <span className="text-xs font-bold text-slate-400 bg-white px-2 py-1 rounded-md border border-slate-100">必填</span>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400 font-medium ml-1">给这个配置起一个容易识别的名称，方便在列表中查找</p>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">角色描述</label>
          <textarea
            value={roleDefinition}
            onChange={(e) => setRoleDefinition(e.target.value)}
            placeholder="例如：你是一位专业的医美咨询顾问，拥有10年皮肤管理经验。你的性格热情、专业、耐心，善于倾听客户烦恼..."
            rows={5}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder:text-slate-400 resize-none"
          />
          <p className="mt-2 text-xs text-slate-400 font-medium ml-1">详细描述 AI 的职业背景、性格特征、服务宗旨等核心人设</p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/50 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
        <h3 className="font-bold text-blue-900 mb-3 text-sm flex items-center gap-2 relative z-10">
            <span className="text-lg">💡</span>
            设计小贴士
        </h3>
        <ul className="text-xs text-blue-800/80 space-y-2 relative z-10 font-medium ml-1">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5"></span>
            角色定义越具体（如包含工龄、擅长领域），AI 的回复越具权威感
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5"></span>
            可以设定性格关键词，如：“幽默风趣”、“严谨专业”、“亲切邻家”
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5"></span>
            建议加入服务宗旨，如：“始终站在客户角度考虑性价比”
          </li>
        </ul>
      </div>

      <div className="flex justify-end pt-4 border-t border-slate-100">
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

