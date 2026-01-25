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
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    {/* Logo Container */}
                    <div className="inline-flex items-center justify-center mb-6">
                        <img src={logoImg} alt="Logo" className="w-20 h-20 object-contain drop-shadow-md" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Helper AI助手
                    </h1>
                    <p className="text-slate-500 text-sm">
                        {isRegisterMode ? '首次使用，请设置管理员账号' : '请登录您的账号'}
                    </p>
                </div>

                {/* Login/Register Card */}
                <Card className="p-8 shadow-xl border-slate-200">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {isRegisterMode && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-700">显示名称（可选）</label>
                                <div className="relative">
                                    <UserPlus className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <Input
                                        type="text"
                                        placeholder="您的昵称，如：张经理"
                                        className="pl-10 h-11"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">用户名</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                <Input
                                    type="text"
                                    placeholder={isRegisterMode ? "设置您的用户名" : "请输入用户名"}
                                    className="pl-10 h-11"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">密码</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                <Input
                                    type="password"
                                    placeholder={isRegisterMode ? "设置密码（至少6位）" : "请输入密码"}
                                    className="pl-10 h-11"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {isRegisterMode && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-700">确认密码</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <Input
                                        type="password"
                                        placeholder="再次输入密码"
                                        className="pl-10 h-11"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg border border-red-100 flex items-center">
                                <span>⚠️ {error}</span>
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full h-11 text-base font-medium shadow-md transition-all hover:scale-[1.02]"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <span className="flex items-center justify-center">
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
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
                        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
                            <p className="text-xs text-blue-800">
                                <b>💡 提示：</b>此账号密码仅用于保护您电脑上的本地数据，与软件授权无关。请牢记您设置的密码。
                            </p>
                        </div>
                    )}
                </Card>

                {/* Footer */}
                <p className="text-center text-xs text-slate-400">
                    &copy; 2026 DT Tech. All rights reserved.
                </p>
            </div>
        </div>
    );
}
