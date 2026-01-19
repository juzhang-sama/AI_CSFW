import React, { useState } from 'react';
import { apiFetch } from '../services/api';
import { Lock, Smartphone, ChevronRight, Loader2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

interface LoginPageProps {
    onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const response = await apiFetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, password })
            });

            const data = await response.json();

            if (data.success) {
                // 登录成功
                onLoginSuccess();
            } else {
                setError(data.message || '登录失败，请检查账号密码');
            }
        } catch (err) {
            setError('连接服务器失败，请检查网络');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    {/* Logo Container */}
                    <div className="inline-flex items-center justify-center mb-6">
                        <img src="/img/logo.png" alt="Logo" className="w-20 h-20 object-contain drop-shadow-md" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Helper AI助手
                    </h1>
                    <p className="text-slate-500 text-sm">
                        专业版授权登录
                    </p>
                </div>

                {/* Login Card */}
                <Card className="p-8 shadow-xl border-slate-200">
                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">手机号码</label>
                            <div className="relative">
                                <Smartphone className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                <Input
                                    type="tel"
                                    placeholder="请输入授权手机号"
                                    className="pl-10 h-11"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">授权密码</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                <Input
                                    type="password"
                                    placeholder="请输入密码"
                                    className="pl-10 h-11"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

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
                                    验证中...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center">
                                    立即登录
                                    <ChevronRight className="w-5 h-5 ml-1" />
                                </span>
                            )}
                        </Button>
                    </form>

                    <div className="mt-6 text-center text-xs text-slate-400">
                        <p>未获得授权？请联系管理员获取激活码</p>
                        <p className="mt-2">本机特征码: {Math.random().toString(36).substr(2, 8).toUpperCase()} (模拟)</p>
                    </div>
                </Card>

                {/* Footer */}
                <p className="text-center text-xs text-slate-400">
                    &copy; 2026 DT Tech. All rights reserved.
                </p>
            </div>
        </div>
    );
}
