import React from 'react';
import { Loader2 } from 'lucide-react';

export type IconButtonVariant = 'default' | 'primary' | 'danger' | 'ghost';
export type IconButtonSize = 'sm' | 'md' | 'lg';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  loading?: boolean;
  'aria-label': string; // 强制要求 aria-label
}

const variantStyles: Record<IconButtonVariant, string> = {
  default: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',
  primary: 'bg-blue-500 text-white hover:bg-blue-600 focus:ring-blue-500',
  danger: 'bg-red-50 text-red-500 hover:bg-red-100 focus:ring-red-500',
  ghost: 'text-gray-500 hover:bg-gray-100 focus:ring-gray-400',
};

const sizeStyles: Record<IconButtonSize, { button: string; icon: string }> = {
  sm: { button: 'min-w-[32px] min-h-[32px] p-1.5', icon: 'w-4 h-4' },
  md: { button: 'min-w-[44px] min-h-[44px] p-2.5', icon: 'w-5 h-5' },
  lg: { button: 'min-w-[52px] min-h-[52px] p-3', icon: 'w-6 h-6' },
};

/**
 * 图标按钮组件 - 符合可访问性规范
 * 
 * 注意: aria-label 是必需的，确保屏幕阅读器用户能理解按钮用途
 * 
 * @example
 * <IconButton
 *   icon={<Trash2 />}
 *   aria-label="删除消息"
 *   variant="danger"
 *   onClick={handleDelete}
 * />
 */
export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  variant = 'default',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  ...props
}) => {
  const baseStyles = 'rounded-lg transition-all focus:ring-2 focus:ring-offset-2 focus:outline-none inline-flex items-center justify-center';
  const disabledStyles = 'disabled:opacity-50 disabled:cursor-not-allowed';
  const sizeConfig = sizeStyles[size];

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeConfig.button} ${disabledStyles} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading ? (
        <Loader2 className={`${sizeConfig.icon} animate-spin`} aria-hidden="true" />
      ) : (
        <span className={sizeConfig.icon} aria-hidden="true">
          {icon}
        </span>
      )}
    </button>
  );
};

export default IconButton;

