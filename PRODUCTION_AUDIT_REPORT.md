# dt-ai-helper 生产环境审计报告

**项目名称**: dt-ai-helper (联道 AI 助手)
**版本**: 1.9.0
**审计日期**: 2025-01-21
**审计标准**: 交付/上线生产环境

---

## 📋 执行摘要

本报告对 dt-ai-helper 项目进行了全面的生产就绪性审计。发现了 **5 个 P0 (阻断级)** 问题、**7 个 P1 (高优先级)** 问题、**8 个 P2 (中优先级)** 问题以及 **5 个 P3 (低优先级)** 问题。

### 关键发现

| 级别 | 数量 | 说明 |
|------|------|------|
| 🔴 P0 | 5 | 必须立即修复，阻断上线 |
| 🟠 P1 | 7 | 上线前必须解决 |
| 🟡 P2 | 8 | 建议上线前解决 |
| 🟢 P3 | 5 | 可在后续迭代中处理 |

**整体评估**: ⛔ **不建议上线**，存在严重安全漏洞和配置问题。

---

## 🔴 P0 - 阻断级问题 (必须立即修复)

### P0-1: 认证系统被完全禁用

**位置**: `python/api_server.py` 第 44-63 行
**问题**: 商业授权检查代码被注释掉，所有 API 接口完全开放
**风险**: 任何人可无限制访问系统功能，造成资源滥用和安全风险

```python
# ========== P0 修复: 暂时禁用商业授权检查 ==========
# TODO: 接入真实的授权服务器后启用
pass
```

**修复方案**:
1. 启用 JWT Token 验证
2. 接入真实的授权服务器
3. 至少启用 API Key 验证作为临时方案

---

### P0-2: 硬编码的测试凭证存在于生产代码

**位置**: `python/ai_expert/auth_manager.py` 第 15-21 行
**问题**: 代码中包含硬编码的测试账号和密码

```python
MOCK_USERS = {
    "13800000000": {
        "password_hash": hashlib.sha256("123456".encode()).hexdigest(),
        "expiry_date": (datetime.now() + timedelta(days=365)).strftime("%Y-%m-%d"),
        "machine_id": None
    }
}
```

**风险**:
- 默认凭证 `13800000000 / 123456` 可被任何人使用
- 硬件绑定可被绕过（首次登录自动绑定）

**修复方案**:
1. 移除所有 MOCK_USERS
2. 实现真实的用户数据库或远程认证服务
3. 使用安全的密码存储机制（bcrypt/argon2）

---

### P0-3: 敏感 API Key 明文存储并已提交到仓库

**位置**: `config/ai_config.json`
**问题**: DeepSeek API Key 以明文形式存储在配置文件中，且已提交到版本控制

```json
{
  "deepseek_api_key": "sk-023917736c6d4157a48075255dcd5d31",
  ...
}
```

**风险**:
- API Key 泄露导致费用被盗刷
- 即使删除文件，Git 历史中仍存在

**修复方案**:
1. **立即轮换该 API Key**（已泄露，必须作废）
2. 使用 `git filter-repo` 清理 Git 历史
3. 改用环境变量存储敏感信息
4. 创建 `config/ai_config.example.json` 作为模板

---

### P0-4: 授权 Token 文件已提交到仓库

**位置**: `python/auth_token.json`
**问题**: 包含用户认证信息的 Token 文件存在于仓库中

```json
{"phone": "13800000000", "hw_id": "906cc82e7fcd36e7709e7165fa452eec", "expiry": 1769429208.210763, "license_expiry": "2027-01-19"}
```

**风险**: 硬件指纹和认证信息泄露

**修复方案**:
1. 从仓库中删除该文件
2. 使用 `git filter-repo` 清理 Git 历史
3. 确保 `.gitignore` 生效

---

### P0-5: 默认不安全的 JWT 密钥

**位置**: `python/ai_expert/config.py` 第 30 行
**问题**: JWT 密钥使用硬编码的默认值

```python
return os.environ.get('JWT_SECRET_KEY', 'dev-secret-key-change-in-production')
```

**风险**: 使用默认密钥时，JWT 可被伪造

**修复方案**:
1. 生产环境必须设置 `JWT_SECRET_KEY` 环境变量
2. 添加启动检查：未配置时拒绝启动
3. 使用至少 256 位的随机密钥

---

## 🟠 P1 - 高优先级问题 (上线前必须解决)

### P1-1: 平台强依赖 Windows

**位置**: `python/requirements-clean.txt`, `python/wechat_auto.py`, `python/message_listener.py`
**问题**: 项目依赖 `uiautomation`、`pywin32`、`comtypes` 等 Windows 专用库

**影响**:
- 无法在 Linux/macOS 服务器部署
- CI/CD 流程受限
- 无法使用 Docker 容器化部署

**修复方案**:
1. 文档中明确标注 Windows Only
2. 添加启动时的平台检查
3. 考虑提供 Web 版本或跨平台方案（长期）

---

### P1-2: Flask 开发服务器用于生产

**位置**: `python/api_server.py` 第 239 行
**问题**: 使用 Flask 内置开发服务器运行

```python
app.run(port=5000, threaded=True)
```

**风险**:
- 开发服务器不具备生产级性能和安全性
- 无法处理高并发
- 无 SSL/TLS 支持

**修复方案**:
1. 使用 Gunicorn + Gevent 或 Waitress 作为 WSGI 服务器
2. 配置反向代理（Nginx）
3. 启用 HTTPS

---

### P1-3: API 认证装饰器使用不一致

**位置**: `python/api_server.py`, `python/ai_expert_api.py`
**问题**: 部分敏感接口使用 `@optional_auth` 而非 `@require_auth`

```python
@ai_expert_bp.route('/generate', methods=['POST'])
@optional_auth  # 暂时改为可选认证
```

**风险**: 敏感操作可被未授权访问

**修复方案**:
1. 所有涉及 AI 生成、发送消息的接口使用 `@require_auth`
2. 完善前端 Token 传递机制
3. 创建认证测试用例

---

### P1-4: 缺少输入验证和 SQL 注入防护

**位置**: `python/ai_expert/database.py`
**问题**: 虽然使用了参数化查询，但部分动态 SQL 构建可能存在风险

**修复方案**:
1. 审计所有数据库操作
2. 使用 ORM（如 SQLAlchemy）替代原生 SQL
3. 添加输入验证层

---

### P1-5: 调试日志打印敏感信息

**位置**: `python/api_server.py` 第 152-156 行
**问题**: 在生产代码中打印完整的请求数据

```python
print(f"\n[DEBUG] Received JSON: {data}")
print(f"[DEBUG] who = {repr(who)}")
print(f"[DEBUG] message = {repr(message)}")
```

**风险**: 敏感用户数据可能泄露到日志

**修复方案**:
1. 移除所有 `print` 语句
2. 使用统一的日志框架（已有 `unified_logger.py`）
3. 配置日志脱敏

---

### P1-6: 错误信息过于详细

**位置**: `python/ai_expert/deepseek_adapter.py`
**问题**: API 错误时返回完整的响应内容

```python
raise Exception(f"API Error: {response.status_code} - {response.text}")
```

**风险**: 可能泄露系统内部信息

**修复方案**:
1. 生产环境返回通用错误信息
2. 详细错误仅记录到日志
3. 使用错误码机制

---

### P1-7: CORS 配置过于宽松

**位置**: `python/api_server.py` 第 21-22 行
**问题**: 默认允许 localhost 来源

```python
ALLOWED_ORIGINS = os.environ.get('ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:3000').split(',')
```

**修复方案**:
1. 生产环境配置具体的域名
2. 禁用 credentials 共享（如非必要）
3. 添加 CORS 配置验证


---

## 🟡 P2 - 中优先级问题 (建议上线前解决)

### P2-1: 测试/调试文件未清理

**位置**: 项目根目录及 `python/` 目录
**问题**: 发现 20+ 个测试/调试文件存在于项目中

```
debug_listener.py, test_listener.py, test_phase2_api.py
python/check_preset_qa.py, python/check_wechat_ui.py
python/fix_preset_qa.py, python/inspect_ui.py
python/rag_debugger.py, python/test_*.py (多个)
```

**风险**:
- 增加攻击面
- 暴露系统内部逻辑
- 打包后体积增大

**修复方案**:
1. 将测试文件移至 `tests/` 目录
2. 在打包脚本中排除测试文件
3. 删除非必要的调试脚本

---

### P2-2: 登录页面硬件特征码是假的

**位置**: `src/pages/LoginPage.tsx` 第 122 行
**问题**: 显示的机器特征码是随机生成的

```tsx
<p className="mt-2">本机特征码: {Math.random().toString(36).substr(2, 8).toUpperCase()} (模拟)</p>
```

**影响**: 用户体验差，无法用于真实的硬件绑定

**修复方案**:
1. 从后端获取真实的硬件特征码
2. 或者移除该显示

---

### P2-3: 缺少健康检查端点集成

**位置**: `python/ai_expert/health_monitor.py`
**问题**: 已实现健康监控模块，但未充分暴露到 API

**修复方案**:
1. 添加 `/api/health` 详细健康检查端点
2. 集成 Prometheus metrics（可选）
3. 配置告警阈值

---

### P2-4: 数据库无备份机制

**问题**: SQLite 数据库无自动备份策略

**风险**: 数据丢失无法恢复

**修复方案**:
1. 实现定时备份脚本
2. 配置备份保留策略
3. 考虑迁移至 PostgreSQL（生产环境）

---

### P2-5: 缺少请求日志和审计追踪

**问题**: 无法追踪用户操作历史

**修复方案**:
1. 添加请求日志中间件
2. 记录关键操作（发送消息、AI 生成等）
3. 实现审计日志表

---

### P2-6: 前端缺少错误边界

**问题**: React 组件错误可能导致整个应用白屏

**修复方案**:
1. 添加 ErrorBoundary 组件
2. 实现优雅的错误回退 UI
3. 集成错误上报（如 Sentry）

---

### P2-7: 消息发送无确认机制

**位置**: `python/wechat_auto.py`
**问题**: 使用 UI 自动化发送消息，无法确认是否成功送达

**修复方案**:
1. 实现发送后验证（检查消息是否出现在对话框）
2. 添加重试机制
3. 记录发送日志

---

### P2-8: Token 过期无自动刷新

**问题**: JWT Token 过期后需要重新登录

**修复方案**:
1. 实现 Refresh Token 机制
2. 前端添加 Token 自动续期逻辑
3. 配置合理的过期时间

---

## 🟢 P3 - 低优先级问题 (可在后续迭代中处理)

### P3-1: 依赖版本过于宽松

**位置**: `python/requirements-clean.txt`
**问题**: 部分依赖使用 `>=` 版本约束

**修复方案**: 使用 `pip freeze` 锁定具体版本

---

### P3-2: 缺少单元测试覆盖率报告

**问题**: 有测试文件但无覆盖率统计

**修复方案**: 集成 pytest-cov，配置覆盖率目标

---

### P3-3: 代码注释混用中英文

**问题**: 部分代码注释不规范

**修复方案**: 统一使用中文注释（或英文）

---

### P3-4: 缺少 API 文档

**问题**: 无 OpenAPI/Swagger 文档

**修复方案**: 使用 flask-restx 或 flasgger 自动生成 API 文档

---

### P3-5: 前端打包未优化

**问题**: 未配置代码分割和懒加载

**修复方案**:
1. 配置 Vite 代码分割
2. 实现路由懒加载
3. 优化图片资源

---

## 📝 上线前检查清单

### 🔴 必须完成 (P0/P1)

- [ ] 轮换泄露的 DeepSeek API Key
- [ ] 清理 Git 历史中的敏感文件
- [ ] 移除 MOCK_USERS，实现真实认证
- [ ] 启用 API 授权检查
- [ ] 配置生产环境 JWT 密钥
- [ ] 使用 WSGI 服务器替代 Flask 开发服务器
- [ ] 配置生产环境 CORS
- [ ] 移除所有 print 调试语句

### 🟡 建议完成 (P2)

- [ ] 清理测试/调试文件
- [ ] 实现数据库备份
- [ ] 添加健康检查端点
- [ ] 配置请求日志

### 📄 环境变量配置模板

```bash
# 必须配置
JWT_SECRET_KEY=<至少256位随机密钥>
DEEPSEEK_API_KEY=<从DeepSeek控制台获取>
ALLOWED_ORIGINS=https://yourdomain.com

# 可选配置
FLASK_ENV=production
LOG_LEVEL=WARNING
DATABASE_PATH=/data/ai_expert.db
```

---

## 结论

该项目功能完整，架构设计合理，但存在多个严重的安全漏洞和配置问题。**强烈建议在解决所有 P0 问题和大部分 P1 问题后再考虑上线**。

预计修复工时：
- P0 问题：2-3 人天
- P1 问题：3-4 人天
- P2 问题：2-3 人天

**审计人**: AI Assistant
**审计完成时间**: 2025-01-21


