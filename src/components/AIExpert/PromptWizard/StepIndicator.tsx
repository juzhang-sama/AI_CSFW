import React from 'react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  onStepClick?: (step: number) => void;
  isEditMode?: boolean;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  currentStep,
  onStepClick,
  isEditMode = false
}) => {
  const steps = [
    { number: 1, title: '行业选择' },
    { number: 2, title: '角色定义' },
    { number: 3, title: '业务逻辑' },
    { number: 4, title: '话术风格' },
    { number: 5, title: '知识库' },
    { number: 6, title: '禁忌词' },
    { number: 7, title: '预设问答' },
    { number: 8, title: '预览保存' }
  ];

  const handleStepClick = (stepNumber: number) => {
    // 编辑模式下可以跳转到任意步骤
    // 新建模式下只能跳转到已完成的步骤
    if (isEditMode || stepNumber <= currentStep) {
      onStepClick?.(stepNumber);
    }
  };

  return (
    <div className="flex items-center justify-between px-2">
      {steps.map((step, index) => (
        <React.Fragment key={step.number}>
          <div
            className={`flex flex-col items-center relative z-10 group ${(isEditMode || step.number <= currentStep) ? 'cursor-pointer' : 'cursor-default'
              }`}
            onClick={() => handleStepClick(step.number)}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shadow-lg ${step.number === currentStep
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white ring-4 ring-blue-100 scale-110'
                  : step.number < currentStep
                    ? 'bg-emerald-500 text-white shadow-emerald-200'
                    : isEditMode
                      ? 'bg-white text-slate-400 border-2 border-slate-200 hover:border-blue-400 hover:text-blue-500'
                      : 'bg-white text-slate-300 border-2 border-slate-100'
                }`}
            >
              {step.number < currentStep ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : step.number}
            </div>
            <div
              className={`mt-2 text-[10px] font-bold uppercase tracking-wider transition-colors duration-300 ${step.number === currentStep
                  ? 'text-blue-600'
                  : step.number < currentStep
                    ? 'text-emerald-500'
                    : 'text-slate-300'
                }`}
            >
              {step.title}
            </div>
          </div>

          {index < steps.length - 1 && (
            <div className="flex-1 h-[2px] mx-2 relative -top-3">
                <div className={`absolute inset-0 rounded-full transition-all duration-500 ${
                    step.number < currentStep ? 'bg-emerald-400' : 'bg-slate-100'
                }`} />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

