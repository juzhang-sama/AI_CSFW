/**
 * UI 组件库统一导出
 *
 * 使用方式:
 * import { Button, Card, Input, Alert, Badge, Skeleton } from '@/components/ui';
 *
 * 或单独导入:
 * import { Button } from '@/components/ui/Button';
 */

// 按钮组件
export { Button } from './Button';
export type { ButtonVariant, ButtonSize } from './Button';

// 图标按钮组件
export { IconButton } from './IconButton';
export type { IconButtonVariant, IconButtonSize } from './IconButton';

// 卡片组件
export { Card, CardHeader, CardContent, CardFooter } from './Card';
export type { CardVariant } from './Card';

// 输入框组件
export { Input } from './Input';
export type { InputSize } from './Input';

// 提示消息组件
export { Alert } from './Alert';
export type { AlertVariant } from './Alert';

// 徽章组件
export { Badge, StatusBadge } from './Badge';
export type { BadgeVariant, BadgeSize } from './Badge';

// 头像组件
export { Avatar } from './Avatar';

// 骨架屏组件
export {
  Skeleton,
  MessageListSkeleton,
  SessionListSkeleton,
  CardSkeleton,
  ReplyGeneratorSkeleton
} from './Skeleton';

