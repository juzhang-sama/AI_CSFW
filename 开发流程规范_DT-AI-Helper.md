# 📘 DT-AI-Helper 项目开发流程规范

## 🎯 项目架构

### 技术栈
- **前端**: Electron + React + TypeScript + Vite
- **后端**: Python Flask + PyInstaller 打包
- **打包工具**: electron-builder (前端) + PyInstaller (后端)

### 关键特性
- **桌面应用**: Electron 主进程管理 Python 后端生命周期
- **本地运行**: 后端运行在 `localhost:5000`
- **打包方式**: Python 代码编译成字节码嵌入 `.exe` 文件

---

## ⚠️ 关键认知：PyInstaller 打包机制

### 工作原理

```
源代码 (python/ai_expert_api.py)
    ↓
PyInstaller 编译
    ↓
字节码嵌入 dt-ai-backend.exe
    ↓
运行时执行 .exe 内部的编译后代码
```

### 重要事实

1. ✅ **运行时执行**: `.exe` 内部的编译后代码
2. ❌ **不会读取**: `_internal` 目录下的 `.py` 源文件
3. ❌ **手动复制无效**: 复制 `.py` 文件到 `dist` 目录不会生效

### 常见误区

| 错误操作 | 为什么无效 | 正确操作 |
|---------|-----------|---------|
| 修改 `_internal/*.py` | 运行时不读取源文件 | 重新打包 |
| 手动复制文件到 `dist` | 不会重新编译 | 运行 PyInstaller |
| 只打包 Electron | Python 后端是旧代码 | 先打包 Python |

---

## 🚀 标准开发流程

### 任何代码修改后的完整流程

#### 步骤 1: 更新版本号 ⭐

**文件**: `package.json`

```json
{
  "version": "2.1.5"  // 递增版本号
}
```

**为什么必须**:
- ✅ 创建新的构建目录（避免文件锁定）
- ✅ 避免缓存问题
- ✅ 保留历史版本
- ✅ 符合版本管理规范

#### 步骤 2: 重新打包 Python 后端 ⭐⭐⭐

```bash
cd C:\Users\wzj\Desktop\liandao\python
pyinstaller api_server.spec --clean --noconfirm
```

**预计时间**: 10-15 分钟

**为什么必须**:
- ✅ 让修改后的代码被编译进 `.exe`
- ✅ 这是最关键的步骤，绝不能跳过！

**成功标志**:
```
Building EXE from EXE-00.toc completed successfully.
```

#### 步骤 3: 重新打包 Electron 应用

```bash
cd C:\Users\wzj\Desktop\liandao
npx electron-builder
```

**预计时间**: 2-3 分钟

**成功标志**:
```
✔ building target=nsis file=dist-installer\2.1.5\DT-AI-Helper-Windows-2.1.5-Setup.exe
```

#### 步骤 4: 测试验证

1. 卸载旧版本
2. 安装新版本
3. 测试修改的功能
4. 检查开发者工具（F12）确认无错误

---

## 🛡️ VS Code 配置（已完成）

### 文件: `.vscode/settings.json`

```json
{
  "files.watcherExclude": {
    "**/dist-installer/**": true,
    "**/python/dist/**": true,
    "**/python/build/**": true
  },
  "files.exclude": {
    "**/dist-installer": true
  },
  "search.exclude": {
    "**/dist-installer": true,
    "**/python/dist": true
  }
}
```

**作用**: 防止 VS Code 监视构建目录，避免文件锁定问题

---

## ❌ 禁止的操作

### 绝不要做的事情

1. ❌ **手动复制文件到 `dist` 目录**
   - 原因: 不会重新编译，修改不会生效

2. ❌ **跳过 Python 后端打包步骤**
   - 原因: `.exe` 内部仍是旧代码

3. ❌ **覆盖旧版本目录**
   - 原因: 文件锁定、缓存问题

4. ❌ **只修改 `.py` 文件不重新打包**
   - 原因: 运行时不读取源文件

---

## 📋 快速检查清单

### 代码修改后，打包前

- [ ] 已更新 `package.json` 版本号
- [ ] 已保存所有修改的文件
- [ ] 已关闭正在运行的应用实例

### 打包过程中

- [ ] 步骤 1: 重新打包 Python 后端（10-15 分钟）
- [ ] 步骤 2: 重新打包 Electron 应用（2-3 分钟）
- [ ] 步骤 3: 验证生成的安装包文件存在

### 测试验证

- [ ] 已卸载旧版本
- [ ] 已安装新版本
- [ ] 已测试修改的功能
- [ ] 已检查开发者工具无错误

---

## 🔧 常见问题

### Q1: 修改了代码但不生效？

**A**: 必须重新打包 Python 后端！

```bash
cd python
pyinstaller api_server.spec --clean --noconfirm
```

### Q2: electron-builder 报错文件被锁定？

**A**: 
1. 检查 VS Code 配置是否正确（`.vscode/settings.json`）
2. 更新版本号，使用新的构建目录
3. 重启 VS Code

### Q3: 如何验证打包是否成功？

**A**: 检查文件修改时间

```bash
# Python 后端
dir python\dist\dt-ai-backend\dt-ai-backend.exe

# Electron 应用
dir dist-installer\2.1.5\DT-AI-Helper-Windows-2.1.5-Setup.exe
```

时间应该是最新的（刚才打包的时间）。

---

## 📊 版本管理策略

### 版本号规则

格式: `主版本.次版本.修订号`

- **主版本**: 重大架构变更
- **次版本**: 新功能添加
- **修订号**: Bug 修复、小改进

### 示例

- `2.1.3` → `2.1.4`: Bug 修复（首次运行向导）
- `2.1.4` → `2.1.5`: Bug 修复（AI 专家创建）
- `2.1.5` → `2.2.0`: 新功能（如果添加新模块）

---

## 🎯 最佳实践

1. **每次修改都更新版本号**
2. **严格遵循打包流程**（不跳过任何步骤）
3. **打包后必须测试**
4. **保留历史版本**（便于回滚）
5. **记录修改内容**（创建 BUGFIX_REPORT）

---

## 📝 相关文档

- `BUGFIX_REPORT_v2.1.5_最终修复.md` - 本次修复的详细报告
- `.vscode/settings.json` - VS Code 配置
- `python/api_server.spec` - PyInstaller 配置

---

**遵循此流程，避免重复踩坑！** ✅

