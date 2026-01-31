import { Home, Settings, Brain, BarChart2, UserPlus } from 'lucide-react';
import logoImg from '../../assets/logo.png';

type Page = 'dashboard' | 'ai-expert' | 'settings' | 'analytics' | 'friend-add';

interface SidebarProps {
    currentPage: Page;
    onNavigate: (page: Page) => void;
    displayName?: string;
}

const Sidebar = ({ currentPage, onNavigate, displayName = '管理员' }: SidebarProps) => {
    const menuItems = [
        { icon: Home, label: '首页', page: 'dashboard' as Page },
        { icon: BarChart2, label: '业务洞察', page: 'analytics' as Page },
        { icon: Brain, label: 'AI专家搭建', page: 'ai-expert' as Page },
        { icon: UserPlus, label: '批量加好友', page: 'friend-add' as Page },
        { icon: Settings, label: '系统设置', page: 'settings' as Page },
    ];

    return (
        <div className="w-64 h-screen bg-slate-950 text-white flex flex-col border-r border-slate-800/50 shadow-2xl relative">
            {/* 渐变装饰 */}
            <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none"></div>

            <div className="relative z-10 p-6 flex items-center space-x-3 mb-4">
                <img src={logoImg} alt="Logo" className="w-10 h-10 rounded-xl object-contain shadow-lg shadow-blue-500/20" />
                <div>
                    <span className="font-bold text-lg tracking-tight block">Helper AI</span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Pro Edition</span>
                </div>
            </div>

            <div className="flex-1 py-2 relative z-10">
                <nav className="space-y-1.5 px-4">
                    {menuItems.map((item, index) => (
                        <button
                            key={index}
                            onClick={() => onNavigate(item.page)}
                            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 group relative ${currentPage === item.page
                                ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/30'
                                : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                                }`}
                        >
                            <item.icon size={18} className={`${currentPage === item.page ? 'text-white' : 'text-slate-400 group-hover:text-blue-400 group-hover:scale-110 transition-transform'}`} />
                            <span className="font-medium text-[14px]">{item.label}</span>
                            {currentPage === item.page && (
                                <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_white]"></div>
                            )}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="p-4 border-t border-slate-800/50 relative z-10 bg-slate-950/50 backdrop-blur-sm">
                <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5 border border-white/5">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center overflow-hidden">
                        <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                            {displayName.slice(0, 2).toUpperCase()}
                        </div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{displayName}</p>
                        <div className="flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] text-slate-500 font-medium">在线</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
