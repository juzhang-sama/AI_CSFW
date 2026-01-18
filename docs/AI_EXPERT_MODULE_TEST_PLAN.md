# 🧪 AI专家模块测试计划

> **测试目标**: 验证API重构后AI专家模块的功能完整性  
> **测试时间**: 2026-01-16  
> **基于文档**: `docs/AI专家与RAG技术文档.md`

---

## 📋 测试范围

### 1. 核心功能测试

| 测试项 | 测试内容 | 预期结果 | 状态 |
|--------|----------|----------|------|
| **三版本回复生成** | 生成激进/保守/专业三种风格回复 | 三个版本风格明显不同 | ⏳ 待测试 |
| **PII脱敏** | 手机号、身份证、地址脱敏 | 敏感信息被替换为*** | ⏳ 待测试 |
| **RAG知识检索** | 从知识库检索相关内容 | 返回相关文档片段 | ⏳ 待测试 |
| **预设问答匹配** | 匹配预设的标准答案 | 优先返回预设答案 | ⏳ 待测试 |
| **意图识别** | 识别客户意图类型 | 正确分类意图 | ⏳ 待测试 |
| **对话阶段检测** | 判断对话所处阶段 | 正确识别阶段 | ⏳ 待测试 |

### 2. 25+ 子模块集成测试

根据 `docs/AI专家与RAG技术文档.md`，需要测试以下模块：

#### 核心业务模块
- [ ] `enhanced_reply_generator.py` - 主入口
- [ ] `deepseek_adapter.py` - LLM调用
- [ ] `intent_recognizer.py` - 意图识别
- [ ] `conversation_stage_manager.py` - 对话阶段

#### Prompt构建模块
- [ ] `enhanced_prompt_builder.py` - Prompt构建
- [ ] `template_loader.py` - 模板加载

#### 安全与隐私模块
- [ ] `pii_masker.py` - PII脱敏
- [ ] `auth.py` - API认证
- [ ] `rate_limiter.py` - 频率限制

#### 数据存储模块
- [ ] `database.py` - 数据库操作
- [ ] `customer_memory.py` - 客户画像
- [ ] `feedback_learner.py` - 反馈学习

#### RAG与知识库模块
- [ ] `knowledge_base_manager.py` - 知识库管理
- [ ] `smart_context_selector.py` - 上下文选择
- [ ] `query_direction_classifier.py` - 查询分类

#### 辅助功能模块
- [ ] `analytics_manager.py` - 数据分析
- [ ] `cost_calculator.py` - 费用计算
- [ ] `customer_info_extractor.py` - 信息提取
- [ ] `notification_service.py` - 通知服务
- [ ] `background_processor.py` - 后台处理
- [ ] `message_queue_manager.py` - 消息队列
- [ ] `logger.py` - 日志工具
- [ ] `error_handler.py` - 错误处理
- [ ] `config.py` - 配置加载
- [ ] `constants.py` - 常量定义

---

## 🧪 测试用例设计

### 测试用例1: 三版本回复生成

**测试数据**:
```json
{
  "session_id": "test_user_001",
  "customer_message": "你们的产品价格是多少？",
  "conversation_history": [
    {"role": "user", "content": "你好"},
    {"role": "assistant", "content": "您好！有什么可以帮您的吗？"}
  ]
}
```

**预期结果**:
- `aggressive`: 积极推销，强调优惠
- `conservative`: 保守回复，提供基础信息
- `professional`: 专业详细，全面介绍

---

### 测试用例2: PII脱敏

**测试数据**:
```json
{
  "customer_message": "我的手机号是13812345678，身份证是110101199001011234，住在北京市朝阳区某某街道123号"
}
```

**预期结果**:
```
我的手机号是138****5678，身份证是1101********1234，住在北京市朝阳区***
```

---

### 测试用例3: RAG知识检索

**前置条件**: 知识库中已上传产品文档

**测试数据**:
```json
{
  "query": "产品有哪些功能？",
  "bound_prompt_id": 1
}
```

**预期结果**:
- 返回3-5个相关文档片段
- 相似度分数 > 0.35
- 包含产品功能描述

---

### 测试用例4: 预设问答匹配

**前置条件**: 数据库中已配置预设问答

**测试数据**:
```json
{
  "question": "价格多少",
  "prompt_id": 1
}
```

**预期结果**:
- 命中预设问答
- 返回标准答案
- 优先级高于RAG检索

---

## 🔧 测试环境准备

### 1. 启动服务
```powershell
# 启动后端服务
.\start_backend.bat

# 启动前端服务
.\start_frontend.bat
```

### 2. 检查配置
- [ ] DeepSeek API Key 已配置
- [ ] 数据库文件存在
- [ ] 知识库已初始化
- [ ] 预设问答已配置

### 3. 准备测试数据
- [ ] 上传测试文档到知识库
- [ ] 配置测试用的AI专家
- [ ] 准备测试用的预设问答

---

## 📊 测试执行步骤

### 步骤1: 环境检查
```powershell
# 检查后端服务
curl http://localhost:5000/api/status

# 检查AI服务
curl http://localhost:5000/api/ai-expert/health
```

### 步骤2: 执行单元测试
```powershell
# 运行Python单元测试
python -m pytest python/tests/ -v

# 运行特定测试
python -m pytest python/tests/test_pii_masker.py -v
```

### 步骤3: 执行集成测试
```powershell
# 测试AI回复生成
python python/test_api_fix.py

# 测试RAG检索
python python/rag_debugger.py --query "测试问题"

# 测试预设问答
python python/check_preset_qa.py
```

### 步骤4: 手动功能测试
- [ ] 在前端界面测试消息发送
- [ ] 测试AI回复生成
- [ ] 测试三个版本的选择
- [ ] 测试知识库上传
- [ ] 测试预设问答配置

---

## ✅ 测试通过标准

### 功能完整性
- [ ] 所有核心功能正常工作
- [ ] 三版本回复风格明显不同
- [ ] PII脱敏准确率 > 95%
- [ ] RAG检索召回率 > 80%
- [ ] 预设问答命中率 > 90%

### 性能指标
- [ ] API响应时间 < 3秒
- [ ] 并发请求支持 > 10
- [ ] 内存占用 < 2GB
- [ ] CPU占用 < 50%

### 稳定性
- [ ] 连续运行1小时无崩溃
- [ ] 错误处理正确
- [ ] 日志记录完整

---

**测试负责人**: AI Assistant  
**测试状态**: ⏳ 准备中  
**下一步**: 启动服务并执行测试

