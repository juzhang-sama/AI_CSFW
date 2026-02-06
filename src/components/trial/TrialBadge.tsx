/**
 * 试用版标识组件
 * 显示在顶部导航栏，包含倒计时
 */

import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { getTrialStatus, isTrialBuild } from '../../services/trialService';

export function TrialBadge() {
  const [remainingHours, setRemainingHours] = useState(0);

  useEffect(() => {
    if (!isTrialBuild()) return;

    // 初始化
    const status = getTrialStatus();
    setRemainingHours(status.remainingHours);

    // 每分钟更新一次倒计时
    const interval = setInterval(() => {
      const status = getTrialStatus();
      setRemainingHours(status.remainingHours);
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  if (!isTrialBuild()) return null;

  const isUrgent = remainingHours <= 12;
  const bgColor = isUrgent ? 'bg-red-500' : 'bg-amber-500';
  const pulseClass = isUrgent ? 'animate-pulse' : '';

  return (
    <div className={`flex items-center space-x-2 px-3 py-1.5 ${bgColor} rounded-full shadow-sm ${pulseClass}`}>
      <Clock className="w-3.5 h-3.5 text-white" />
      <span className="text-xs font-bold text-white tracking-tight">
        试用版 | 剩余 {remainingHours} 小时
      </span>
    </div>
  );
}

