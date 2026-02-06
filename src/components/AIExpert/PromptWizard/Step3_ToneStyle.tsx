import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';

interface Step3Props {
  config: PromptConfig;
  onUpdate: (updates: Partial<PromptConfig>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const Step3_ToneStyle: React.FC<Step3Props> = ({
  config,
  onUpdate,
  onNext,
  onPrev
}) => {
  const [toneStyle, setToneStyle] = useState(config.tone_style);
  const [replyLength, setReplyLength] = useState(config.reply_length);
  const [emojiUsage, setEmojiUsage] = useState(config.emoji_usage);

  const handleNext = () => {
    onUpdate({
      tone_style: toneStyle,
      reply_length: replyLength,
      emoji_usage: emojiUsage
    });
    onNext();
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">3</span>
          话术风格
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">设定 AI 的“语感”，让它说话更像您的金牌员工。</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* 语气风格 */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm">
          <label className="block text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
            语气风格
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
                { id: 'professional', icon: '🎓', label: '专业正式', desc: '严谨客观，适合 B2B / 高端服务' },
                { id: 'friendly', icon: '😊', label: '亲切热情', desc: '温暖有礼，适合零售 / 生活服务' },
                { id: 'casual', icon: '💬', label: '轻松口语', desc: '活泼自然，拉近距离 / 年轻客群' }
            ].map((item) => (
                <button
                    key={item.id}
                    onClick={() => setToneStyle(item.id)}
                    className={`relative p-4 rounded-xl border-2 text-left transition-all duration-300 group ${
                    toneStyle === item.id
                        ? 'border-blue-500 bg-blue-50/50 shadow-md shadow-blue-100'
                        : 'border-slate-100 hover:border-blue-200 hover:bg-slate-50'
                    }`}
                >
                    <div className="text-2xl mb-2 group-hover:scale-110 transition-transform origin-left">{item.icon}</div>
                    <div className={`font-bold text-sm mb-1 ${toneStyle === item.id ? 'text-blue-700' : 'text-slate-700'}`}>
                        {item.label}
                    </div>
                    <div className="text-xs text-slate-500 font-medium leading-relaxed">
                        {item.desc}
                    </div>
                    {toneStyle === item.id && (
                        <div className="absolute top-3 right-3 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/40 animate-in zoom-in">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                    )}
                </button>
            ))}
          </div>
        </div>

        {/* 回复长度 */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm">
          <label className="block text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <span className="w-1 h-4 bg-indigo-500 rounded-full"></span>
            单次回复长度
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
                { id: 'short', label: '精简', desc: '< 50字', detail: '言简意赅，直奔主题' },
                { id: 'medium', label: '适中', desc: '50-150字', detail: '逻辑清晰，信息完整' },
                { id: 'long', label: '详细', desc: '> 150字', detail: '全面详尽，深度解答' }
            ].map((item) => (
                <button
                    key={item.id}
                    onClick={() => setReplyLength(item.id)}
                    className={`relative p-4 rounded-xl border-2 text-center transition-all duration-300 ${
                    replyLength === item.id
                        ? 'border-indigo-500 bg-indigo-50/50 shadow-md shadow-indigo-100'
                        : 'border-slate-100 hover:border-indigo-200 hover:bg-slate-50'
                    }`}
                >
                    <div className={`font-bold text-sm mb-1 ${replyLength === item.id ? 'text-indigo-700' : 'text-slate-700'}`}>
                        {item.label}
                    </div>
                    <div className={`text-xs font-black uppercase tracking-wider mb-2 ${replyLength === item.id ? 'text-indigo-500' : 'text-slate-400'}`}>
                        {item.desc}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                        {item.detail}
                    </div>
                </button>
            ))}
          </div>
        </div>

        {/* Emoji 使用 */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm">
          <label className="block text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <span className="w-1 h-4 bg-emerald-500 rounded-full"></span>
            表情包 (Emoji) 浓度
          </label>
          <div className="flex gap-3">
            {[
                { id: 'none', label: '严禁使用', icon: '🚫' },
                { id: 'occasional', label: '点缀使用', icon: '✨' },
                { id: 'frequent', label: '多多益善', icon: '🎉' }
            ].map((item) => (
                <button
                    key={item.id}
                    onClick={() => setEmojiUsage(item.id)}
                    className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all duration-300 flex items-center justify-center gap-2 ${
                    emojiUsage === item.id
                        ? 'border-emerald-500 bg-emerald-50/50 text-emerald-700 font-bold shadow-md shadow-emerald-100'
                        : 'border-slate-100 text-slate-600 font-medium hover:border-emerald-200 hover:bg-slate-50'
                    }`}
                >
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-sm">{item.label}</span>
                </button>
            ))}
          </div>
        </div>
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

