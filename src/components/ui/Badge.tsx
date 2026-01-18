import React from 'react';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
export type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-yellow-100 text-yellow-700',
  error: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-[10px]',
  md: 'px-2 py-1 text-xs',
};

/**
 * 徽章/标签组件
 * 
 * @example
 * <Badge variant="success">在线</Badge>
 * <Badge variant="error" size="sm">离线</Badge>
 */
export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center font-medium rounded ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};

/**
 * 带圆点的状态徽章
 */
interface StatusBadgeProps {
  status: 'online' | 'offline' | 'busy' | 'away';
  label?: string;
}

const statusConfig: Record<string, { color: string; label: string }> = {
  online: { color: 'bg-green-500', label: '在线' },
  offline: { color: 'bg-gray-400', label: '离线' },
  busy: { color: 'bg-red-500', label: '忙碌' },
  away: { color: 'bg-yellow-500', label: '离开' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const config = statusConfig[status];
  
  return (
    <span 
      className="inline-flex items-center space-x-1.5"
      role="status"
      aria-label={label || config.label}
    >
      <span 
        className={`w-2 h-2 rounded-full ${config.color}`} 
        aria-hidden="true"
      />
      <span className="text-xs text-gray-600">{label || config.label}</span>
    </span>
  );
};

export default Badge;

