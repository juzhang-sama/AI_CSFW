import Sidebar from './Sidebar';
import packageJson from '../../../package.json';
import { TrialBadge } from '../trial';

type Page = 'dashboard' | 'ai-expert' | 'settings' | 'analytics' | 'friend-add';

interface MainLayoutProps {
    children: React.ReactNode;
    currentPage: Page;
    onNavigate: (page: Page) => void;
    displayName?: string;
}

const pageTitle: Record<Page, string> = {
    'dashboard': '仪表盘',
    'ai-expert': 'AI 专家配置',
    'analytics': '业务洞察中心',
    'friend-add': '批量添加好友',
    'settings': '系统设置'
};

const MainLayout = ({ children, currentPage, onNavigate, displayName = '管理员' }: MainLayoutProps) => {
    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-900">
            <Sidebar currentPage={currentPage} onNavigate={onNavigate} displayName={displayName} />
            <main className="flex-1 overflow-auto relative flex flex-col custom-scrollbar">
                <header className="h-16 bg-white/70 backdrop-blur-xl border-b border-white/40 flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm transition-all duration-300">
                    <div>
                        <h2 className="text-lg font-black text-slate-800 tracking-tight">
                            {pageTitle[currentPage]}
                        </h2>
                        <p className="text-[10px] text-slate-400 font-bold tracking-[0.15em]">智能商业中心</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <TrialBadge />
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-white rounded-full border border-slate-200 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)] animate-pulse"></span>
                            <span className="text-[11px] font-bold text-slate-600 tracking-tight">v{packageJson.version}</span>
                        </div>
                    </div>
                </header>
                <div className="p-8 flex-1">
                    <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default MainLayout;
