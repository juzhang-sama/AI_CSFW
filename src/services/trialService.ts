/**
 * 试用版服务
 * 管理48小时试用期的计时和状态
 */

const TRIAL_STORAGE_KEY = 'trial_start_time';
const TRIAL_DURATION_HOURS = 48;

export interface TrialStatus {
  isTrialMode: boolean;
  isExpired: boolean;
  remainingHours: number;
  startTime: number | null;
}

/**
 * 检查是否为试用版构建
 * 通过环境变量 VITE_TRIAL_MODE 控制
 */
export function isTrialBuild(): boolean {
  return import.meta.env.VITE_TRIAL_MODE === 'true';
}

/**
 * 获取试用开始时间，如果没有则初始化
 */
function getOrInitTrialStartTime(): number {
  const stored = localStorage.getItem(TRIAL_STORAGE_KEY);
  if (stored) {
    return parseInt(stored, 10);
  }
  // 首次启动，记录开始时间
  const now = Date.now();
  localStorage.setItem(TRIAL_STORAGE_KEY, now.toString());
  return now;
}

/**
 * 计算剩余小时数
 */
function calculateRemainingHours(startTime: number): number {
  const elapsed = Date.now() - startTime;
  const elapsedHours = elapsed / (1000 * 60 * 60);
  const remaining = TRIAL_DURATION_HOURS - elapsedHours;
  return Math.max(0, Math.ceil(remaining));
}

/**
 * 获取试用状态
 */
export function getTrialStatus(): TrialStatus {
  if (!isTrialBuild()) {
    return {
      isTrialMode: false,
      isExpired: false,
      remainingHours: 0,
      startTime: null,
    };
  }

  const startTime = getOrInitTrialStartTime();
  const remainingHours = calculateRemainingHours(startTime);
  const isExpired = remainingHours <= 0;

  return {
    isTrialMode: true,
    isExpired,
    remainingHours,
    startTime,
  };
}

/**
 * 试用版联系信息
 */
export const TRIAL_CONTACT = {
  phone: '15232452263',
  companyName: '天才群策科技有限责任公司',
};

