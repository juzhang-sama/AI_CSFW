import React from 'react';
import { AlertCircle, CheckCircle, AlertTriangle, Info, X } from 'lucide-react';

export type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles: Record<AlertVariant, { bg: string; border: string; text: string; icon: React.ReactNode }> = {
  success: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-700',
    icon: <CheckCircle className="w-5 h-5 text-green-500" aria-hidden="true" />,
  },
  error: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-700',
    icon: <AlertCircle className="w-5 h-5 text-red-500" aria-hidden="true" />,
  },
  warning: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-700',
    icon: <AlertTriangle className="w-5 h-5 text-yellow-500" aria-hidden="true" />,
  },
  info: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    icon: <Info className="w-5 h-5 text-blue-500" aria-hidden="true" />,
  },
};

/**
 * 通用提示消息组件
 * 
 * @example
 * <Alert variant="success" title="操作成功">
 *   您的更改已保存。
 * </Alert>
 * 
 * @example
 * <Alert variant="error" dismissible onDismiss={() => setError(null)}>
 *   {errorMessage}
 * </Alert>
 */
export const Alert: React.FC<AlertProps> = ({
  variant,
  title,
  children,
  dismissible = false,
  onDismiss,
  className = '',
}) => {
  const styles = variantStyles[variant];

  return (
    <div
      className={`p-3 ${styles.bg} border ${styles.border} rounded-lg ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0 mt-0.5">{styles.icon}</div>
        <div className={`flex-1 ${styles.text} text-sm`}>
          {title && <p className="font-semibold">{title}</p>}
          <div className={title ? 'mt-1' : ''}>{children}</div>
        </div>
        {dismissible && onDismiss && (
          <button
            onClick={onDismiss}
            className={`flex-shrink-0 p-1 rounded hover:bg-black/5 transition-colors ${styles.text}`}
            aria-label="关闭提示"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Alert;

