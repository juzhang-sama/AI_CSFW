import React from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeStyles = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

/**
 * 头像组件
 * 
 * @example
 * <Avatar name="张三" />
 * <Avatar name="李四" src="/avatar.jpg" size="lg" />
 */
export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  className = '',
}) => {
  const initial = name.slice(0, 1).toUpperCase();
  
  if (src) {
    return (
      <img
        src={src}
        alt={`${name}的头像`}
        className={`${sizeStyles[size]} rounded-lg object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeStyles[size]} bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg flex items-center justify-center text-gray-500 font-bold ${className}`}
      role="img"
      aria-label={`${name}的头像`}
    >
      {initial}
    </div>
  );
};

export default Avatar;

