# 🚀 部署前检查清单

> 本清单确保 dt-ai-helper 在上线前完成所有必要的准备工作。

---

## ✅ 代码质量检查

### 必须完成
- [ ] 所有 TypeScript 编译无错误 (`npm run build`)
- [ ] ESLint 检查通过 (`npm run lint`)
- [ ] Python 代码无语法错误
- [ ] 单元测试通过 (`python -m pytest python/tests/`)

### 建议完成
- [ ] 移除所有 `console.log` 调试语句
- [ ] 移除所有 `print()` 调试语句
- [ ] 检查无硬编码的测试数据

---

## 🔐 安全检查

### API 认证
- [x] 所有敏感 API 端点已添加 `@require_auth`
- [x] 调试端点已添加认证保护
- [ ] 生产环境 API Key 已生成（32位以上随机字符串）

### 敏感信息
- [ ] `.env` 文件不在 Git 仓库中
- [ ] `config/ai_config.json` 中无真实 API Key
- [ ] 日志中不输出敏感信息

### CORS 配置
- [ ] `ALLOWED_ORIGINS` 已配置为生产域名
- [ ] 移除 `localhost` 开发域名（生产环境）

---

## ⚙️ 配置检查

### 环境变量
- [ ] `DEEPSEEK_API_KEY` 已配置
- [ ] `APP_API_KEY` 已配置
- [ ] `JWT_SECRET_KEY` 已配置（32位以上）
- [ ] `ALLOWED_ORIGINS` 已配置

### 打包配置
- [x] `electron-builder.json5` 已更新 appId
- [x] `electron-builder.json5` 已更新 productName
- [x] `build/icon.ico` 图标文件已准备 ✅
- [x] `build/icon.png` 图标文件已准备 ✅

### 版本号
- [x] `package.json` 版本号已更新 (1.8.0)
- [x] `CHANGELOG.md` 已更新

---

## 📦 打包测试

### Windows
- [ ] 运行 `npm run build` 成功
- [ ] 安装包可正常安装
- [ ] 应用可正常启动
- [ ] 微信自动化功能正常

### 功能测试
- [ ] 微信连接状态检测正常
- [ ] 消息监听功能正常
- [ ] AI 回复生成正常
- [ ] 消息发送功能正常

---

## 📊 监控准备

### 健康检查
- [x] `/api/ai/health` 端点可用
- [x] `/api/ai/health/metrics` 端点可用
- [ ] 监控告警已配置（可选）

### 日志
- [ ] 日志目录 `logs/` 已创建
- [ ] 日志级别设置为 `INFO`（生产环境）
- [ ] 日志轮转已配置（可选）

---

## 📋 文档检查

- [x] README.md 已更新
- [x] CHANGELOG.md 已更新
- [x] `.env.example` 已创建
- [x] `build/README.md` 图标说明已创建

---

## 🔧 快速命令

```powershell
# 1. 代码检查
npm run lint
npm run build

# 2. 运行测试
python -m pytest python/tests/ -v

# 3. 健康检查
curl http://localhost:5000/api/ai/health

# 4. 打包应用
npm run build
```

---

## ⚠️ 上线前最后确认

- [ ] 已在测试环境完整测试
- [ ] 已备份当前生产数据（如有）
- [ ] 已通知相关人员
- [ ] 已准备回滚方案

---

**检查完成日期**: ____________

**检查人**: ____________

