import { useState, useEffect } from 'react';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import { AIExpertConfig } from './pages/AIExpertConfig';
import AnalyticsPage from './pages/AnalyticsPage';
import { Settings } from './pages/Settings';
import FriendAddPage from './pages/FriendAddPage';
import { MessageProvider } from './contexts';
import { FirstRunWizard } from './pages/FirstRunWizard';
import { LoginPage } from './pages/LoginPage';
import { apiFetch } from './services/api';
import { getTrialStatus } from './services/trialService';
import { TrialExpiredPage } from './components/trial';

type Page = 'dashboard' | 'ai-expert' | 'settings' | 'analytics' | 'friend-add';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [isFirstRun, setIsFirstRun] = useState<boolean | null>(null);

  // 授权状态管理
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  // 用户显示名称
  const [displayName, setDisplayName] = useState<string>(() => {
    return localStorage.getItem('user_display_name') || '管理员';
  });

  // 1. 检查授权状态（带重试机制，等待后端启动）
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 180;  // 最多重试180次（约3分钟，等待后端加载模型）
    const retryDelay = 1000; // 每次间隔1秒

    const checkAuth = async () => {
      try {
        const response = await apiFetch('/api/auth/verify');
        const data = await response.json();
        if (data.valid) {
          setIsAuthenticated(true);
          // 从验证接口获取显示名称
          if (data.display_name) {
            setDisplayName(data.display_name);
            localStorage.setItem('user_display_name', data.display_name);
          }
        } else {
          // 未认证状态，清除旧的 localStorage 数据
          localStorage.clear();
          setDisplayName('管理员');
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error(`Auth check failed (attempt ${retryCount + 1}/${maxRetries}):`, error);
        retryCount++;
        if (retryCount < maxRetries) {
          // 后端可能还在启动，等待后重试
          setTimeout(checkAuth, retryDelay);
        } else {
          // 重试耗尽，视为未认证
          console.warn('后端连接失败，进入登录/注册流程');
          setIsAuthenticated(false);
        }
      }
    };
    checkAuth();
  }, []);

  // 2. 授权通过后，检查是否初次运行
  useEffect(() => {
    if (isAuthenticated) {
      const checkStatus = async () => {
        try {
          const response = await apiFetch('/api/ai/config/check-first-run');
          const data = await response.json();
          if (data.success) {
            setIsFirstRun(data.first_run);
          } else {
            setIsFirstRun(false);
          }
        } catch (error) {
          console.error('Failed to check first run status:', error);
          setIsFirstRun(false);
        }
      };
      checkStatus();
    }
  }, [isAuthenticated]);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'ai-expert':
        return <AIExpertConfig />;
      case 'analytics':
        return <div className="p-4"><AnalyticsPage /></div>;
      case 'friend-add':
        return <FriendAddPage />;
      case 'settings':
        // 传递退出登录的回调给设置页（如果需要）
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  // 阶段 1: 检查授权中
  if (isAuthenticated === null) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
    </div>;
  }

  // 阶段 1.5: 试用版过期检查
  const trialStatus = getTrialStatus();
  if (trialStatus.isTrialMode && trialStatus.isExpired) {
    return <TrialExpiredPage />;
  }

  // 阶段 2: 未授权，显示登录页
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  // 阶段 3: 检查 FirstRun 中 (已授权)
  if (isFirstRun === null) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
    </div>;
  }

  // 阶段 4: 初次运行向导
  if (isFirstRun) {
    return <FirstRunWizard onComplete={() => setIsFirstRun(false)} />;
  }

  // 阶段 5: 主程序
  return (
    <MessageProvider>
      <MainLayout currentPage={currentPage} onNavigate={setCurrentPage} displayName={displayName}>
        {renderPage()}
      </MainLayout>
    </MessageProvider>
  );
}

export default App;
