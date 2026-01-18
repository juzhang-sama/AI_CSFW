# 🧠 ai_expert 模块上下文摘要

> **用途**: 供新 Agent 会话快速理解本模块的核心逻辑
> **更新时间**: 2025-01-14
> **版本**: 1.5.0

---

## 📌 模块定位

`ai_expert/` 是 dt-ai-helper 的 **AI 核心引擎**，负责：
- 生成三种风格的智能客服回复 (激进/保守/专业)
- 识别客户意图和对话阶段
- RAG 知识库检索
- 客户画像记忆

---

## 🎯 核心入口

| 文件 | 类/函数 | 职责 |
|------|---------|------|
| `enhanced_reply_generator.py` | `EnhancedReplyGenerator.generate_three_versions()` | **主入口** - 生成三版本回复 |
| `database.py` | `AIExpertDatabase` | 数据持久化 |
| `knowledge_base_manager.py` | `KnowledgeBaseManager.search()` | RAG 向量检索 |

---

## 🔄 数据处理流水线

```
用户消息 → PII脱敏 → 意图识别 → 上下文筛选 → 阶段判断 → RAG检索 → Prompt构建 → LLM生成 → 反馈学习
```

**关键模块对应**:
1. `pii_masker.py` - 脱敏手机号/身份证/银行卡
2. `intent_recognizer.py` - 识别咨询/异议/兴趣/成交/投诉
3. `smart_context_selector.py` - 智能筛选相关对话历史
4. `conversation_stage_manager.py` - 判断开场/深入/成交阶段
5. `knowledge_base_manager.py` + `database.py` - RAG + 预设问答
6. `enhanced_prompt_builder.py` - 构建 System Prompt
7. `deepseek_adapter.py` - 调用 DeepSeek API
8. `feedback_learner.py` - 记录用户选择

---

## 📡 公共 API

### REST 端点 (通过 ai_expert_api.py 暴露)

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/ai/generate` | POST | 生成三版本回复 |
| `/api/ai/prompts` | GET/POST | Prompt 配置管理 |
| `/api/ai/preset-qa` | GET/POST | 预设问答管理 |
| `/api/ai/knowledge-base` | GET/POST | 知识库文档管理 |
| `/api/ai/feedback` | POST | 提交用户反馈 |

### 核心函数签名

```python
# enhanced_reply_generator.py
def generate_three_versions(
    session_id: str,
    customer_message: str,
    system_prompt_config: Dict,
    prompt_id: int,
    conversation_history: List[Dict] = None
) -> Dict:
    """
    Returns: {
        "success": bool,
        "aggressive": str,      # 激进版回复
        "conservative": str,    # 保守版回复
        "professional": str,    # 专业版回复
        "metadata": {...},      # 意图/阶段等元数据
        "tokens_used": int,
        "cost": float
    }
    """
```

---

## 🗄️ 数据库表结构

| 表名 | 用途 | 关键字段 |
|------|------|----------|
| `prompts` | AI 角色配置 | role_definition, business_logic |
| `preset_qa` | 预设问答 | question_pattern, answer, match_type |
| `ai_suggestions` | AI 建议历史 | aggressive, conservative, professional |
| `customer_memory` | 客户画像 | memory_data (JSON) |
| `feedback` | 用户反馈 | selected_version, rating |

---

## 🔗 外部依赖

| 依赖 | 用途 | 调用位置 |
|------|------|----------|
| DeepSeek API | LLM 生成 | `deepseek_adapter.py` |
| Sentence-Transformers | 文本向量化 | `knowledge_base_manager.py` |
| SQLite | 数据存储 | `database.py` |

---

## ⚠️ 开发禁令

1. **所有 LLM 调用必须通过 `DeepSeekAdapter`** - 禁止直接调用 API
2. **PII 处理必须在 `pii_masker.py`** - 禁止在其他模块处理敏感信息
3. **Prompt 模板必须版本化** - 存放在 `templates/` 目录
4. **禁止硬编码 API Key** - 通过 config 或环境变量获取

---

## 📋 待办事项 (TODO)

- [ ] 支持多知识库切换
- [ ] 优化向量检索阈值自适应
- [ ] 添加 A/B 测试框架
- [ ] 支持流式输出 (SSE)

---

## 🐛 已知问题

1. **高并发下 SQLite 锁** - 已通过 WAL 模式缓解，极端情况仍可能出现
2. **向量模型加载慢** - 首次请求约 3-5 秒，后续请求正常

---

## 🔍 快速调试

```powershell
# 测试 AI 回复生成
python python/test_api_fix.py

# 检查预设问答
python python/check_preset_qa.py

# RAG 调试
python python/rag_debugger.py --query "你的问题"
```

