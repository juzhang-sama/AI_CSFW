import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
}

/**
 * 基础骨架屏组件
 * 
 * @example
 * <Skeleton className="w-32 h-4" />
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
}) => {
  const style = {
    width: width,
    height: height,
  };

  return (
    <div
      className={`animate-pulse bg-gray-200 rounded ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
};

/**
 * 消息列表骨架屏
 */
export const MessageListSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 p-4" aria-busy="true" aria-label="加载中">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-start space-x-3">
          <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="w-24 h-3" />
            <Skeleton className="w-full h-16 rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * 会话列表骨架屏
 */
export const SessionListSkeleton: React.FC = () => {
  return (
    <div className="space-y-2 p-2" aria-busy="true" aria-label="加载会话列表">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center space-x-3 p-3">
          <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="flex justify-between">
              <Skeleton className="w-20 h-3" />
              <Skeleton className="w-10 h-2" />
            </div>
            <Skeleton className="w-32 h-2" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * 卡片骨架屏
 */
export const CardSkeleton: React.FC = () => {
  return (
    <div 
      className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 space-y-4"
      aria-busy="true"
      aria-label="加载内容"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="w-32 h-5" />
        <Skeleton className="w-16 h-8 rounded-lg" />
      </div>
      <Skeleton className="w-full h-20" />
      <div className="flex space-x-2">
        <Skeleton className="w-20 h-8 rounded-lg" />
        <Skeleton className="w-20 h-8 rounded-lg" />
      </div>
    </div>
  );
};

/**
 * AI 回复生成骨架屏
 */
export const ReplyGeneratorSkeleton: React.FC = () => {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="生成回复中">
      {[1, 2, 3].map((i) => (
        <div 
          key={i} 
          className="p-4 rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="w-16 h-4" />
            <Skeleton className="w-12 h-3" />
          </div>
          <Skeleton className="w-full h-16" />
          <div className="flex space-x-2">
            <Skeleton className="flex-1 h-8 rounded-lg" />
            <Skeleton className="w-16 h-8 rounded-lg" />
            <Skeleton className="flex-1 h-8 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default Skeleton;

