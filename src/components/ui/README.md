# 🧩 UI 组件库使用指南

> 本文档介绍 `src/components/ui/` 目录下的通用 UI 组件库使用方法。

---

## 📦 快速导入

```tsx
// 推荐：统一导入
import { Button, Card, Input, Alert, Badge, Skeleton } from '../components/ui';

// 或单独导入
import { Button } from '../components/ui/Button';
```

---

## 🔘 Button 按钮

### 基础用法

```tsx
<Button variant="primary">主要按钮</Button>
<Button variant="secondary">次要按钮</Button>
<Button variant="danger">危险按钮</Button>
<Button variant="ghost">幽灵按钮</Button>
```

### 尺寸

```tsx
<Button size="sm">小按钮</Button>
<Button size="md">中按钮</Button>
<Button size="lg">大按钮</Button>
```

### 加载状态

```tsx
<Button loading={isSubmitting}>
  提交中...
</Button>
```

### 带图标

```tsx
import { Send } from 'lucide-react';

<Button icon={<Send className="w-4 h-4" />}>
  发送消息
</Button>
```

---

## 🖼️ IconButton 图标按钮

> ⚠️ `aria-label` 是必需属性，确保可访问性

```tsx
import { IconButton } from '../components/ui';
import { Trash2, Edit, Star } from 'lucide-react';

<IconButton
  icon={<Trash2 />}
  aria-label="删除消息"
  variant="danger"
  onClick={handleDelete}
/>

<IconButton
  icon={<Edit />}
  aria-label="编辑内容"
  variant="default"
/>

<IconButton
  icon={<Star />}
  aria-label="收藏"
  variant="ghost"
  size="sm"
/>
```

---

## 📝 Input 输入框

### 基础用法

```tsx
<Input
  label="监听关键词"
  placeholder="请输入关键词"
  value={keyword}
  onChange={(e) => setKeyword(e.target.value)}
/>
```

### 错误状态

```tsx
<Input
  label="API Key"
  error="API Key 格式不正确"
  value={apiKey}
  onChange={(e) => setApiKey(e.target.value)}
/>
```

### 提示文字

```tsx
<Input
  label="搜索"
  hint="支持模糊搜索"
  placeholder="输入关键词..."
/>
```

---

## 🃏 Card 卡片

### 基础用法

```tsx
<Card variant="default">
  <CardHeader title="会话统计" subtitle="最近7天" />
  <CardContent>
    <p>总会话数: 128</p>
  </CardContent>
  <CardFooter>
    <Button size="sm">查看详情</Button>
  </CardFooter>
</Card>
```

### 变体

```tsx
<Card variant="compact">紧凑卡片</Card>
<Card variant="hover">悬浮效果卡片</Card>
```

---

## ⚠️ Alert 提示

```tsx
<Alert variant="success" title="操作成功">
  您的更改已保存。
</Alert>

<Alert variant="error" title="操作失败">
  网络连接错误，请重试。
</Alert>

<Alert variant="warning">
  此操作不可撤销！
</Alert>

<Alert variant="info" dismissible onDismiss={() => setShow(false)}>
  新版本已发布，请刷新页面。
</Alert>
```

---

## 🏷️ Badge 徽章

```tsx
<Badge variant="success">在线</Badge>
<Badge variant="error">离线</Badge>
<Badge variant="warning" size="sm">待处理</Badge>
<Badge variant="info">新消息</Badge>
```

### 状态徽章

```tsx
import { StatusBadge } from '../components/ui';

<StatusBadge status="online" />
<StatusBadge status="offline" />
<StatusBadge status="busy" label="会议中" />
```

---

## 👤 Avatar 头像

```tsx
import { Avatar } from '../components/ui';

<Avatar name="张三" />
<Avatar name="李四" size="lg" />
<Avatar name="王五" src="/avatars/wangwu.jpg" />
```

---

## 💀 Skeleton 骨架屏

### 基础骨架

```tsx
<Skeleton className="w-32 h-4" />
<Skeleton className="w-full h-20 rounded-lg" />
```

### 预设骨架屏

```tsx
import { 
  SessionListSkeleton, 
  MessageListSkeleton,
  CardSkeleton,
  ReplyGeneratorSkeleton 
} from '../components/ui';

// 会话列表加载中
{isLoading ? <SessionListSkeleton /> : <SessionList />}

// 消息列表加载中
{isLoading ? <MessageListSkeleton /> : <MessageList />}

// AI 回复生成中
{isGenerating ? <ReplyGeneratorSkeleton /> : <ReplyList />}
```

---

## ✅ 可访问性检查清单

使用组件时，请确保：

- [ ] 图标按钮都有 `aria-label`
- [ ] 表单输入框都有 `label` 或 `aria-label`
- [ ] 加载状态使用了 `loading` 属性
- [ ] 错误提示使用了 `Alert` 组件的 `error` 变体

