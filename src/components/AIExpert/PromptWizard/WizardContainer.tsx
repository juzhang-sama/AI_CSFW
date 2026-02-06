import React, { useState } from 'react';
import { Step0_Industry } from './Step0_Industry';
import { Step1_RoleDefinition } from './Step1_RoleDefinition';
import { Step2_BusinessLogic } from './Step2_BusinessLogic';
import { Step3_ToneStyle } from './Step3_ToneStyle';
import { Step4_Knowledge } from './Step4_Knowledge';
import { Step5_Forbidden } from './Step5_Forbidden';
import { Step6_PresetQA } from './Step6_PresetQA';
import { Step7_Preview } from './Step7_Preview';
import { StepIndicator } from './StepIndicator';


export interface PromptConfig {
  id?: number;
  name: string;
  industry?: string; // High-level context
  role_definition: string;
  business_logic: string;
  tone_style: string;
  reply_length: string;
  emoji_usage: string;
  knowledge_base: Array<{ topic: string; points: string[] }>;
  forbidden_words: string[];
  keywords?: Array<{ keyword: string; match_type: string; priority: number }>;
  preset_qa?: Array<{ question_patterns?: string[]; question_pattern?: string; answer: string; match_type: string; priority: number }>;
}

interface WizardContainerProps {
  onSave: (config: PromptConfig) => void;
  onCancel: () => void;
  initialConfig?: Partial<PromptConfig>;
}

export const WizardContainer: React.FC<WizardContainerProps> = ({
  onSave,
  onCancel,
  initialConfig
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  // 判断是否为编辑模式（如果有初始配置名称则为编辑模式）
  const isEditMode = !!(initialConfig?.name);

  const [config, setConfig] = useState<PromptConfig>({
    id: initialConfig?.id,
    name: initialConfig?.name || '',
    industry: initialConfig?.industry || 'General',
    role_definition: initialConfig?.role_definition || '',
    business_logic: initialConfig?.business_logic || '',
    tone_style: initialConfig?.tone_style || 'professional',
    reply_length: initialConfig?.reply_length || 'medium',
    emoji_usage: initialConfig?.emoji_usage || 'occasional',
    knowledge_base: initialConfig?.knowledge_base || [],
    forbidden_words: initialConfig?.forbidden_words || [],
    keywords: initialConfig?.keywords || [],
    preset_qa: initialConfig?.preset_qa || []
  });

  const totalSteps = 8;

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleStepClick = (step: number) => {
    setCurrentStep(step);
  };

  const handleUpdateConfig = (updates: Partial<PromptConfig>) => {
    setConfig({ ...config, ...updates });
  };

  const handleSave = () => {
    onSave(config);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Step0_Industry
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
          />
        );
      case 2:
        return (
          <Step1_RoleDefinition
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
          />
        );
      case 3:
        return (
          <Step2_BusinessLogic
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        );
      case 4:
        return (
          <Step3_ToneStyle
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        );
      case 5:
        return (
          <Step4_Knowledge
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        );
      case 6:
        return (
          <Step5_Forbidden
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        );
      case 7:
        return (
          <Step6_PresetQA
            config={config}
            onUpdate={handleUpdateConfig}
            onNext={handleNext}
            onPrev={handlePrev}
          />
        );
      case 8:
        return (
          <Step7_Preview
            config={config}
            onSave={handleSave}
            onPrev={handlePrev}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 animate-in fade-in zoom-in duration-500">
      <div className="bg-white/70 backdrop-blur-2xl rounded-[32px] shadow-2xl border border-white/50 p-8">
        <div className="flex justify-between items-center mb-8">
            <div>
                <h1 className="text-2xl font-black text-slate-800 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                AI 专家配置向导
                </h1>
                <p className="text-sm text-slate-500 font-medium mt-1">
                定制您的专属 AI 助手，只需简单的几步设置
                </p>
            </div>
            <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
            >
                取消配置
            </button>
        </div>

        <StepIndicator
          currentStep={currentStep}
          totalSteps={totalSteps}
          onStepClick={handleStepClick}
          isEditMode={isEditMode}
        />

        <div className="mt-8 min-h-[400px]">
          {renderStep()}
        </div>

        {/* 导航按钮通常在各步骤组件内部，此处为全局底部区域（已将取消按钮移至右上角以优化体验） */}
      </div>
    </div>
  );
};

