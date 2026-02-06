import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Lock, User, ChevronRight, Loader2, UserPlus } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import logoImg from '../assets/logo.png';

interface LoginPageProps {
    onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    // 判断是登录模式还是注册模式
    const [isRegisterMode, setIsRegisterMode] = useState<boolean | null>(null);
    const [checkingUsers, setCheckingUsers] = useState(true);

    // 检查是否已有用户（带重试机制，等待后端启动）
    useEffect(() => {
        let retryCount = 0;
        const maxRetries = 30;  // 最多重试30次（约30秒，等待后端加载模型）
        const retryDelay = 1000; // 每次间隔1秒

        const checkHasUsers = async () => {
            try {
                const response = await apiFetch('/api/auth/has-users');
                const data = await response.json();
                if (data.success) {
                    // 如果没有用户，进入注册模式
                    setIsRegisterMode(!data.has_users);
                    setCheckingUsers(false);
                } else {
                    setIsRegisterMode(false);
                    setCheckingUsers(false);
                }
            } catch (err) {
                console.error(`检查用户状态失败 (尝试 ${retryCount + 1}/${maxRetries}):`, err);
                retryCount++;
                if (retryCount < maxRetries) {
                    // 后端可能还在启动，等待后重试
                    setTimeout(checkHasUsers, retryDelay);
                } else {
                    // 重试耗尽，默认进入注册模式（首次安装更可能）
                    console.warn('后端连接失败，默认进入注册模式');
                    setIsRegisterMode(true);
                    setCheckingUsers(false);
                }
            }
        };
        checkHasUsers();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // 注册模式下检查密码确认
        if (isRegisterMode && password !== confirmPassword) {
            setError('两次输入的密码不一致');
            return;
        }

        setIsLoading(true);

        // 带重试机制的提交
        let retryCount = 0;
        const maxRetries = 10;  // 增加到10次
        const retryDelay = 1000;

        const doSubmit = async (): Promise<void> => {
            try {
                const endpoint = isRegisterMode ? '/api/auth/register' : '/api/auth/login';
                const body = isRegisterMode
                    ? { username, password, display_name: displayName || username }
                    : { username, password };

                const response = await apiFetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });

                const data = await response.json();

                if (data.success) {
                    // 注册模式下，清除所有旧的 localStorage 数据，确保全新开始
                    if (isRegisterMode) {
                        localStorage.clear();
                    }
                    // 保存显示名称到 localStorage
                    if (data.display_name) {
                        localStorage.setItem('user_display_name', data.display_name);
                    }
                    onLoginSuccess();
                } else {
                    setError(data.message || (isRegisterMode ? '注册失败' : '登录失败，请检查账号密码'));
                    setIsLoading(false);
                }
            } catch (err) {
                console.error(`提交失败 (尝试 ${retryCount + 1}/${maxRetries}):`, err);
                retryCount++;
                if (retryCount < maxRetries) {
                    // 等待后重试
                    await new Promise(resolve => setTimeout(resolve, retryDelay));
                    return doSubmit();
                } else {
                    setError('连接服务器失败，请稍后重试');
                    setIsLoading(false);
                }
            }
        };

        await doSubmit();
    };

    // 加载中状态
    if (checkingUsers) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 relative overflow-hidden flex items-center justify-center p-4">
            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse delay-1000"></div>
                <div className="absolute top-[20%] right-[20%] w-[30%] h-[30%] bg-emerald-500/10 rounded-full blur-[80px]"></div>
            </div>

            <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-500">
                {/* Header */}
                <div className="text-center mb-8">
                    {/* Logo Container */}
                    <div className="inline-flex items-center justify-center mb-6 relative group">
                         <div className="absolute inset-0 bg-blue-500/30 rounded-full blur-xl group-hover:bg-blue-400/40 transition-colors duration-500"></div>
                         <img src={logoImg} alt="Logo" className="w-24 h-24 object-contain relative z-10 drop-shadow-2xl transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2">
                        Helper AI助手
                    </h1>
                    <p className="text-slate-400 text-sm font-medium">
                        {isRegisterMode ? '首次使用，请设置管理员账号' : '新一代智能商业助手'}
                    </p>
                </div>

                {/* Login/Register Card */}
                <Card className="p-8 shadow-2xl border-white/10 bg-white/10 backdrop-blur-xl rounded-[32px]">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {isRegisterMode && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider ml-1">显示名称</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <UserPlus className="h-5 w-5 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                                    </div>
                                    <Input
                                        type="text"
                                        placeholder="您的昵称，如：张经理"
                                        className="pl-11 h-12 bg-slate-900/50 border-slate-700/50 text-white placeholder:text-slate-500 rounded-xl focus:bg-slate-900/80 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider ml-1">用户名</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <User className="h-5 w-5 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                                </div>
                                <Input
                                    type="text"
                                    placeholder={isRegisterMode ? "设置您的用户名" : "请输入用户名"}
                                    className="pl-11 h-12 bg-slate-900/50 border-slate-700/50 text-white placeholder:text-slate-500 rounded-xl focus:bg-slate-900/80 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider ml-1">密码</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                                </div>
                                <Input
                                    type="password"
                                    placeholder={isRegisterMode ? "设置密码（至少6位）" : "请输入密码"}
                                    className="pl-11 h-12 bg-slate-900/50 border-slate-700/50 text-white placeholder:text-slate-500 rounded-xl focus:bg-slate-900/80 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {isRegisterMode && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider ml-1">确认密码</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                                    </div>
                                    <Input
                                        type="password"
                                        placeholder="再次输入密码"
                                        className="pl-11 h-12 bg-slate-900/50 border-slate-700/50 text-white placeholder:text-slate-500 rounded-xl focus:bg-slate-900/80 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="p-4 text-sm text-rose-200 bg-rose-500/10 rounded-xl border border-rose-500/20 flex items-center animate-in slide-in-from-top-2">
                                <span className="mr-2">⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full h-12 text-base font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border-none rounded-xl mt-4"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <span className="flex items-center justify-center">
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin text-white/70" />
                                    {isRegisterMode ? '注册中...' : '验证中...'}
                                </span>
                            ) : (
                                <span className="flex items-center justify-center">
                                    {isRegisterMode ? '创建账号并开始使用' : '立即登录'}
                                    <ChevronRight className="w-5 h-5 ml-1" />
                                </span>
                            )}
                        </Button>
                    </form>

                    {isRegisterMode && (
                        <div className="mt-6 p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                            <p className="text-xs text-blue-200 leading-relaxed">
                                <b>💡 安全提示：</b>此账号密码仅用于保护您电脑上的本地数据。我们非常重视您的隐私，所有数据仅存储在本地。
                            </p>
                        </div>
                    )}
                </Card>

                {/* Footer */}
                <p className="text-center text-xs text-slate-600 mt-8 font-medium">
                    &copy; 2026 DT Tech. All rights reserved.
                </p>
            </div>
        </div>
    );
}
