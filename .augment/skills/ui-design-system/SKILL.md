---
name: UI Design System
description: 项目 UI 设计规范、颜色 Token、间距圆角定义及常用的 TailwindCSS 组件样式。
---

# 🎨 UI 设计规范

> 本规范确保 dt-ai-helper 项目 UI 的一致性和可维护性。

---

## 📐 设计 Token

### 颜色系统
- **主色**: `blue-500` (#3B82F6)
- **微信绿**: `bg-[#95ec69]` (消息气泡)
- **文字主色**: `gray-800`
- **边框**: `gray-200`

### 间距与圆角
- **标准间距**: `p-4` (16px)
- **卡片/消息圆角**: `rounded-2xl` (16px)
- **按钮圆角**: `rounded-lg` (8px)

---

## 🔲 组件样式规范

### 按钮 (Button)
- **主要**: `bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all`
- **幽灵**: `text-blue-500 hover:bg-blue-50 rounded-lg transition-all`

### 卡片 (Card)
- **标准**: `bg-white rounded-2xl shadow-xl border border-gray-200 p-6`

### 输入框 (Input)
- **标准**: `px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none`

---

## ⚠️ 开发禁令
1. **禁止使用内联 style**。
2. **禁止硬编码颜色**。
3. **禁止使用 px 单位** (使用 Tailwind 系统)。
4. **必须支持 disabled 状态**。
5. **必须有 hover 变体和过渡动画**。
