/**
 * 试用版过期锁定页面
 * 试用期结束后显示，完全阻止应用使用
 */

import { Lock, Phone, Building2 } from 'lucide-react';
import { TRIAL_CONTACT } from '../../services/trialService';
import logo from '../../assets/logo.png';

export function TrialExpiredPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img src={logo} alt="Logo" className="h-20 w-20 object-contain" />
        </div>

        {/* 锁定图标 */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
            <Lock className="w-10 h-10 text-red-400" />
          </div>
        </div>

        {/* 标题 */}
        <h1 className="text-2xl font-bold text-white text-center mb-2">
          试用期已结束
        </h1>
        <p className="text-slate-400 text-center mb-8">
          您的48小时试用期已过，软件功能已锁定
        </p>

        {/* 解锁提示 */}
        <div className="bg-white/5 rounded-2xl p-6 mb-6">
          <p className="text-slate-300 text-center mb-4">
            解锁正式版请联系我们
          </p>
          
          {/* 联系方式 */}
          <div className="space-y-3">
            <div className="flex items-center justify-center space-x-3 text-white">
              <Phone className="w-5 h-5 text-blue-400" />
              <span className="text-lg font-medium">{TRIAL_CONTACT.phone}</span>
            </div>
            <div className="flex items-center justify-center space-x-3 text-slate-300">
              <Building2 className="w-5 h-5 text-blue-400" />
              <span className="text-sm">{TRIAL_CONTACT.companyName}</span>
            </div>
          </div>
        </div>

        {/* 底部提示 */}
        <p className="text-xs text-slate-500 text-center">
          感谢您试用我们的产品，期待与您合作！
        </p>
      </div>
    </div>
  );
}

