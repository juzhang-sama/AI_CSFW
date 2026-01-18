---
name: Accessibility Checker
description: 确保 dt-ai-helper 项目的 UI 对所有用户（包括使用辅助技术的用户）都是可访问的。
---

# ♿ UI 可访问性检查清单

> 本清单确保 dt-ai-helper 项目的 UI 对所有用户（包括使用辅助技术的用户）都是可访问的。
> 每次创建或修改 UI 组件时，必须逐项检查。

---

## 🏷️ 语义化 HTML

### 必须遵守

| 检查项 | 正确示例 | 错误示例 |
|--------|----------|----------|
| 按钮使用 `<button>` | `<button onClick={...}>提交</button>` | `<div onClick={...}>提交</div>` |
| 链接使用 `<a>` | `<a href="/page">链接</a>` | `<span onClick={...}>链接</span>` |
| 导航使用 `<nav>` | `<nav>...</nav>` | `<div className="nav">...</div>` |
| 主内容使用 `<main>` | `<main>...</main>` | `<div className="main">...</div>` |
| 列表使用 `<ul>/<ol>` | `<ul><li>项目</li></ul>` | `<div><div>项目</div></div>` |
| 标题使用 `<h1>-<h6>` | `<h2>标题</h2>` | `<div className="title">标题</div>` |

### 标题层级规则

```tsx
// ✅ 正确：标题层级连续
<h1>页面标题</h1>
  <h2>章节标题</h2>
    <h3>子章节</h3>

// ❌ 错误：跳过层级
<h1>页面标题</h1>
  <h3>子章节</h3>  // 跳过了 h2
```

---

## 🎯 ARIA 属性

### 图标按钮 (必须)

```tsx
// ✅ 正确：有 aria-label
<button aria-label="删除消息" onClick={handleDelete}>
  <Trash2 className="w-4 h-4" />
</button>

// ❌ 错误：无障碍用户无法理解按钮用途
<button onClick={handleDelete}>
  <Trash2 className="w-4 h-4" />
</button>
```

### 加载状态

```tsx
// ✅ 正确：告知屏幕阅读器正在加载
<div aria-busy="true" aria-live="polite">
  <Loader2 className="animate-spin" />
  <span>加载中...</span>
</div>

// 加载完成后
<div aria-busy="false">
  {content}
</div>
```

### 模态框/对话框

```tsx
// ✅ 正确：完整的模态框属性
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="dialog-title"
  aria-describedby="dialog-description"
>
  <h2 id="dialog-title">确认删除</h2>
  <p id="dialog-description">此操作不可撤销</p>
</div>
```

### 表单元素

```tsx
// ✅ 正确：label 与 input 关联
<label htmlFor="keyword-input">监听关键词</label>
<input id="keyword-input" type="text" />

// 或使用 aria-label
<input aria-label="监听关键词" type="text" />

// ❌ 错误：无关联
<span>监听关键词</span>
<input type="text" />
```

### 状态指示器

```tsx
// ✅ 正确：连接状态对屏幕阅读器可见
<div
  className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
  role="status"
  aria-label={isConnected ? '已连接' : '未连接'}
/>

// ❌ 错误：仅靠颜色传达信息
<div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
```

---

## ⌨️ 键盘导航

### 必须支持

| 按键 | 预期行为 |
|------|----------|
| `Tab` | 按顺序聚焦到下一个交互元素 |
| `Shift + Tab` | 聚焦到上一个交互元素 |
| `Enter` / `Space` | 激活按钮/链接 |
| `Escape` | 关闭模态框/下拉菜单 |
| `Arrow Keys` | 在列表/菜单中导航 |

### 焦点样式 (必须可见)

```tsx
// ✅ 正确：焦点状态清晰可见
<button className="focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none">
  按钮
</button>

// ❌ 错误：移除焦点样式
<button className="outline-none focus:outline-none">
  按钮
</button>
```

### 焦点陷阱 (模态框)

```tsx
// 模态框打开时，焦点应被限制在模态框内
// 推荐使用 @headlessui/react 或 react-focus-lock
import { Dialog } from '@headlessui/react';

<Dialog open={isOpen} onClose={setIsOpen}>
  {/* 焦点自动被限制在 Dialog 内 */}
</Dialog>
```

---

## 🎨 颜色与对比度

### 对比度要求

| 元素类型 | 最低对比度 | 推荐对比度 |
|----------|------------|------------|
| 正文文字 | 4.5:1 | 7:1 |
| 大文字 (18px+) | 3:1 | 4.5:1 |
| UI 组件边框 | 3:1 | 4.5:1 |

### 项目颜色对比度参考

| 组合 | 对比度 | 状态 |
|------|--------|------|
| `gray-800` on `white` | 12.6:1 | ✅ 优秀 |
| `gray-500` on `white` | 4.6:1 | ✅ 通过 |
| `gray-400` on `white` | 2.9:1 | ⚠️ 仅用于装饰 |
| `white` on `blue-500` | 4.5:1 | ✅ 通过 |
| `white` on `green-500` | 3.4:1 | ⚠️ 大文字可用 |

### 不仅依赖颜色

```tsx
// ✅ 正确：颜色 + 图标 + 文字
<div className="text-red-500 flex items-center">
  <AlertCircle className="w-4 h-4 mr-2" />
  <span>错误：操作失败</span>
</div>

// ❌ 错误：仅靠颜色区分
<span className="text-red-500">失败</span>
<span className="text-green-500">成功</span>
```

---

## 📱 响应式与触摸

### 触摸目标尺寸

```tsx
// ✅ 正确：最小 44x44px 触摸区域
<button className="min-w-[44px] min-h-[44px] p-3">
  <Icon className="w-5 h-5" />
</button>

// ❌ 错误：触摸区域太小
<button className="p-1">
  <Icon className="w-3 h-3" />
</button>
```

---

## ✅ 组件检查清单模板

每次创建新组件时，复制此清单并逐项确认：

```markdown
## 组件: [组件名称]

### 语义化
- [ ] 使用正确的 HTML 标签
- [ ] 标题层级连续

### ARIA
- [ ] 图标按钮有 aria-label
- [ ] 加载状态有 aria-busy
- [ ] 表单元素有关联 label

### 键盘
- [ ] 可通过 Tab 聚焦
- [ ] 焦点样式可见 (focus:ring-2)
- [ ] 支持 Enter/Space 激活
- [ ] 模态框支持 Escape 关闭

### 颜色
- [ ] 文字对比度 >= 4.5:1
- [ ] 不仅依赖颜色传达信息

### 触摸
- [ ] 触摸目标 >= 44x44px
```

---

## 🛠️ 测试工具推荐

| 工具 | 用途 | 使用方式 |
|------|------|----------|
| **axe DevTools** | 自动检测 a11y 问题 | Chrome 扩展 |
| **WAVE** | 可视化 a11y 问题 | Chrome 扩展 |
| **Lighthouse** | 综合审计 | Chrome DevTools |
| **键盘测试** | 手动测试 | 仅用键盘操作页面 |
| **屏幕阅读器** | 真实体验 | NVDA (Windows) / VoiceOver (Mac) |
