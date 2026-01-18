import { useState } from 'react';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import { AIExpertConfig } from './pages/AIExpertConfig';
import AnalyticsPage from './pages/AnalyticsPage';
import { Settings } from './pages/Settings';
import { MessageProvider } from './contexts';
import { FirstRunWizard } from './pages/FirstRunWizard';
import { apiFetch } from './services/api';
import { useEffect } from 'react';

type Page = 'dashboard' | 'ai-expert' | 'settings' | 'analytics';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [isFirstRun, setIsFirstRun] = useState<boolean | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await apiFetch('/api/ai/config/check-first-run');
        const data = await response.json();
        if (data.success) {
          setIsFirstRun(data.first_run);
        } else {
          setIsFirstRun(false); // 降级处理，不阻塞
        }
      } catch (error) {
        console.error('Failed to check first run status:', error);
        setIsFirstRun(false);
      }
    };
    checkStatus();
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'ai-expert':
        return <AIExpertConfig />;
      case 'analytics':
        return <div className="p-4"><AnalyticsPage /></div>;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  if (isFirstRun === null) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
    </div>;
  }

  if (isFirstRun) {
    return <FirstRunWizard onComplete={() => setIsFirstRun(false)} />;
  }

  return (
    <MessageProvider>
      <MainLayout currentPage={currentPage} onNavigate={setCurrentPage}>
        {renderPage()}
      </MainLayout>
    </MessageProvider>
  );
}

export default App;
