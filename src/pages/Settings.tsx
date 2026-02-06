import React, { useState } from 'react';
import { MonitorConfig } from '../components/Settings/MonitorConfig';
import { AIAuthConfig } from '../components/Settings/AIAuthConfig';
import { Settings as SettingsIcon, MessageSquare, Bot, Database, Shield, ChevronRight } from 'lucide-react';

type TabType = 'monitor' | 'ai' | 'database';

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('monitor');

  const tabs = [
    {
      id: 'monitor' as TabType,
      name: '微信监听配置',
      icon: MessageSquare,
      description: '管理自动回复的触发规则与对象'
    },
    {
      id: 'ai' as TabType,
      name: 'AI 模型接入',
      icon: Bot,
      description: '配置 DeepSeek API 及预算控制'
    },
    {
      id: 'database' as TabType,
      name: '数据与存储',
      icon: Database,
      description: '管理聊天记录与知识库数据'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto p-8 h-[calc(100vh-2rem)] overflow-hidden flex flex-col">
      <div className="mb-8 animate-in slide-in-from-top-4 duration-500">
        <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3 mb-2">
          <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/30">
            <SettingsIcon className="w-8 h-8 text-white" />
          </div>
          系统全局设置
        </h1>
        <p className="text-slate-500 ml-14 font-medium">配置您的 AI 助手工作方式与系统参数</p>
      </div>

      <div className="flex flex-1 gap-8 overflow-hidden">
        {/* 侧边导航 */}
        <div className="w-80 flex-shrink-0 flex flex-col gap-3 animate-in slide-in-from-left-4 duration-500 delay-150">
           {tabs.map((tab) => {
             const Icon = tab.icon;
             const isActive = activeTab === tab.id;
             return (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id)}
                 className={`group relative p-4 rounded-2xl text-left transition-all duration-300 border ${
                   isActive
                   ? 'bg-white border-blue-100 shadow-lg shadow-blue-500/10 scale-100'
                   : 'bg-white/50 border-transparent hover:bg-white hover:border-slate-100 hover:shadow-md scale-95 hover:scale-100 opacity-70 hover:opacity-100'
                 }`}
               >
                 <div className="flex items-center gap-4 relative z-10">
                   <div className={`p-3 rounded-xl transition-colors ${
                     isActive ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30' : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600'
                   }`}>
                     <Icon className="w-6 h-6" />
                   </div>
                   <div className="flex-1">
                     <h3 className={`font-bold text-base mb-0.5 ${isActive ? 'text-slate-800' : 'text-slate-600'}`}>
                       {tab.name}
                     </h3>
                     <p className="text-xs text-slate-400 font-medium line-clamp-1">
                       {tab.description}
                     </p>
                   </div>
                   {isActive && (
                     <ChevronRight className="w-5 h-5 text-blue-500 animate-pulse" />
                   )}
                 </div>
                 {isActive && (
                   <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600 rounded-l-2xl"></div>
                 )}
               </button>
             );
           })}

           {/* 版本信息卡片 */}
           <div className="mt-auto bg-slate-50 rounded-2xl p-5 border border-slate-100 text-center">
              <div className="w-12 h-12 bg-white rounded-full mx-auto mb-3 flex items-center justify-center shadow-sm">
                <Shield className="w-6 h-6 text-emerald-500" />
              </div>
              <h4 className="font-bold text-slate-700 text-sm">系统状态</h4>
              <p className="text-xs text-slate-400 mt-1 mb-3">版本 2.2.6 (专业版)</p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-bold">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                 运行正常
              </div>
           </div>
        </div>

        {/* 主内容区域 */}
        <div className="flex-1 bg-white/80 backdrop-blur-xl rounded-[32px] border border-white shadow-2xl shadow-slate-200/50 p-8 overflow-y-auto custom-scrollbar relative animate-in zoom-in-95 duration-500 delay-200">
           {/* 装饰背景 */}
           <div className="absolute top-0 right-0 w-96 h-96 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-60"></div>

           <div className="relative z-10">
             {activeTab === 'monitor' && (
               <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                 <MonitorConfig />
               </div>
             )}

             {activeTab === 'ai' && (
               <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                 <AIAuthConfig />
               </div>
             )}

             {activeTab === 'database' && (
               <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                 <div className="text-center py-20">
                   <div className="w-24 h-24 bg-slate-50 rounded-full mx-auto mb-6 flex items-center justify-center shadow-inner">
                     <Database className="w-10 h-10 text-slate-300" />
                   </div>
                   <h2 className="text-xl font-bold text-slate-800 mb-2">数据管理模块</h2>
                   <p className="text-slate-500 max-w-md mx-auto">
                     高级数据导入/导出、聊天记录归档及知识库备份功能正在开发中，将在下个版本推出。
                   </p>
                 </div>
               </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};
