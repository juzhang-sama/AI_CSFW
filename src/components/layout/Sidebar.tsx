import { Home, Settings, Brain, BarChart2, UserPlus, Sparkles } from 'lucide-react';
import logoImg from '../../assets/logo.png';

type Page = 'dashboard' | 'ai-expert' | 'settings' | 'analytics' | 'friend-add';

interface SidebarProps {
    currentPage: Page;
    onNavigate: (page: Page) => void;
    displayName?: string;
}

const Sidebar = ({ currentPage, onNavigate, displayName = '管理员' }: SidebarProps) => {
    const menuItems = [
        { icon: Home, label: '概览', page: 'dashboard' as Page },
        { icon: BarChart2, label: '业务洞察', page: 'analytics' as Page },
        { icon: Brain, label: 'AI 专家', page: 'ai-expert' as Page },
        { icon: UserPlus, label: '拓客工具', page: 'friend-add' as Page },
        { icon: Settings, label: '系统设置', page: 'settings' as Page },
    ];

    return (
        <div className="w-72 h-screen bg-[#0F172A] text-white flex flex-col border-r border-slate-800/60 shadow-2xl relative overflow-hidden group">
            {/* 极光背景效果 */}
            <div className="absolute top-[-20%] left-[-20%] w-[140%] h-[60%] bg-blue-600/10 blur-[100px] rounded-full pointer-events-none animate-pulse duration-[5000ms]"></div>
            <div className="absolute bottom-[-10%] right-[-20%] w-[100%] h-[40%] bg-indigo-600/10 blur-[80px] rounded-full pointer-events-none"></div>

            {/* Logo 区域 */}
            <div className="relative z-10 px-6 py-8 flex items-center gap-4">
                <div className="relative">
                    <div className="absolute inset-0 bg-blue-500/30 blur-lg rounded-full"></div>
                    <img src={logoImg} alt="Logo" className="w-11 h-11 relative rounded-xl object-contain shadow-xl shadow-blue-500/20 border border-white/10 bg-slate-900/50" />
                </div>
                <div className="flex flex-col">
                    <span className="font-bold text-lg tracking-tight leading-none text-white/90">Helper AI</span>
                    <span className="text-[10px] text-blue-400 font-bold uppercase tracking-[0.2em] mt-1.5 flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        专业版
                    </span>
                </div>
            </div>

            {/* 导航菜单 */}
            <div className="flex-1 px-4 py-4 space-y-1 relative z-10 overflow-y-auto custom-scrollbar">
                <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">导航菜单</p>
                <nav className="space-y-1">
                    {menuItems.map((item, index) => {
                        const isActive = currentPage === item.page;
                        return (
                            <button
                                key={index}
                                onClick={() => onNavigate(item.page)}
                                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${
                                    isActive
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/40'
                                    : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                                }`}
                            >
                                {/* 激活态的光泽动画 */}
                                {isActive && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] animate-[shimmer_2s_infinite]"></div>
                                )}

                                <item.icon size={20} className={`relative z-10 transition-colors ${
                                    isActive ? 'text-white' : 'group-hover:text-blue-400'
                                }`} strokeWidth={isActive ? 2.5 : 2} />

                                <span className={`relative z-10 font-medium text-[14px] ${
                                    isActive ? 'font-semibold' : ''
                                }`}>{item.label}</span>

                                {isActive && (
                                    <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_white]"></div>
                                )}
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* 底部用户信息 */}
            <div className="p-4 relative z-10">
                <div className="glass-dark rounded-2xl p-1 border border-white/5 backdrop-blur-xl">
                    <div className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
                        <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700/50 flex items-center justify-center overflow-hidden shadow-inner relative">
                            <div className="absolute inset-0 bg-gradient-to-tr from-blue-600 to-purple-600 opacity-80 group-hover:opacity-100 transition-opacity"></div>
                            <span className="relative z-10 font-bold text-xs text-white">
                                {displayName.slice(0, 2).toUpperCase()}
                            </span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-200 truncate group-hover:text-white transition-colors">{displayName}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium">系统在线</span>
                            </div>
                        </div>
                        <Settings className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors opacity-0 group-hover:opacity-100" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
