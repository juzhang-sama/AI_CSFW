# RAG 功能交付验证清单

## 📋 验证清单

在交付给客户之前，请按照此清单逐项验证。

---

## ✅ P0 级别验证（必须通过）

### P0-1: 异常处理

- [ ] **测试脚本**: 运行 `python python/test_p0_1_exception_handling.py`
- [ ] **文件不存在**: 上传不存在的文件，应返回友好错误
- [ ] **空文件**: 上传空文件，应返回 "文件为空" 错误
- [ ] **加密 PDF**: 上传加密 PDF，应返回 "PDF 已加密" 错误
- [ ] **错误响应格式**: 检查错误响应包含 `success`, `error`, `error_code` 字段

**验证命令**:
```bash
# 测试文件不存在
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@nonexistent.pdf"

# 预期响应
{
  "success": false,
  "error": "文件不存在或无法访问",
  "error_code": "FILE_NOT_FOUND"
}
```

---

### P0-2: 向量存储备份

- [ ] **测试脚本**: 运行 `python python/test_p0_2_backup_mechanism.py`
- [ ] **正常保存**: 上传文档后检查 `data/vector_store/vectors.npy` 存在
- [ ] **备份清理**: 确认 `vectors.npy.backup` 在成功保存后被删除
- [ ] **临时文件清理**: 确认 `vectors.npy.tmp` 不存在
- [ ] **数据完整性**: 重启服务后数据能正常加载

**验证命令**:
```bash
# 检查向量文件
ls -lh data/vector_store/

# 应该看到
# vectors.npy
# metadata.pkl
# 不应该看到 .backup 或 .tmp 文件
```

---

### P0-3: 文件大小限制

- [ ] **测试脚本**: 运行 `python python/test_p0_3_file_size_limit.py`
- [ ] **Flask 配置**: 确认 `app.config['MAX_CONTENT_LENGTH']` 已设置
- [ ] **413 处理器**: 确认 `@app.errorhandler(413)` 已注册
- [ ] **大文件拒绝**: 上传 >10MB 文件，应返回 413 错误
- [ ] **API 层检查**: 上传 >10MB 文件，应在 API 层被拦截

**验证命令**:
```bash
# 创建 11MB 测试文件
dd if=/dev/zero of=large.pdf bs=1M count=11

# 上传大文件
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@large.pdf"

# 预期响应
{
  "success": false,
  "error": "文件大小超过限制（最大 10MB）",
  "error_code": "FILE_TOO_LARGE"
}
```

---

## ✅ P1 级别验证（强烈建议）

### P1-1: 健康检查

- [ ] **测试脚本**: 运行 `python python/test_p1_1_health_check.py`
- [ ] **端点可访问**: `GET /api/ai/rag/health` 返回 200
- [ ] **状态字段完整**: 响应包含 `healthy`, `model_loaded`, `model_name`, `vector_count`, `last_error`
- [ ] **模型加载状态**: `model_loaded` 与实际状态一致
- [ ] **向量计数准确**: `vector_count` 与实际向量数量一致

**验证命令**:
```bash
# 健康检查
curl http://localhost:5000/api/ai/rag/health

# 预期响应（模型已加载）
{
  "success": true,
  "healthy": true,
  "model_loaded": true,
  "model_name": "paraphrase-multilingual-MiniLM-L12-v2",
  "vector_count": 150,
  "last_error": null
}
```

---

### P1-3: 查询缓存

- [ ] **测试脚本**: 运行 `python python/test_p1_3_query_cache.py`
- [ ] **缓存初始化**: `KnowledgeBaseManager` 包含 `query_cache` 属性
- [ ] **缓存命中**: 相同查询第二次应更快（查看日志 "缓存命中"）
- [ ] **TTL 过期**: 5 分钟后缓存应过期
- [ ] **LRU 淘汰**: 超过 100 条缓存应淘汰最旧的

**验证命令**:
```bash
# 第一次查询（慢）
time curl -X POST http://localhost:5000/api/ai/query \
  -H "Content-Type: application/json" \
  -d '{"query": "测试查询"}'

# 第二次查询（快，应该看到日志 "缓存命中"）
time curl -X POST http://localhost:5000/api/ai/query \
  -H "Content-Type: application/json" \
  -d '{"query": "测试查询"}'
```

---

### P1-2: 内容去重

- [ ] **测试脚本**: 运行 `python python/test_p1_2_deduplication.py`
- [ ] **哈希计算**: `_calculate_chunk_hash()` 方法存在
- [ ] **元数据包含哈希**: 向量元数据包含 `content_hash` 字段
- [ ] **重复检测**: 上传相同文档，日志显示 "所有内容已存在"
- [ ] **去重统计**: 日志显示 "去重后: X/Y 个唯一块"

**验证命令**:
```bash
# 第一次上传
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@test.pdf"

# 第二次上传相同文件（应该跳过）
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@test.pdf"

# 查看日志，应该看到 "所有内容已存在，跳过索引"
```

---

## 🔍 集成测试

### 完整流程测试

- [ ] **启动服务**: `python python/api_server.py` 无错误
- [ ] **健康检查**: RAG 服务状态正常
- [ ] **上传文档**: 成功上传 PDF、DOCX、图片、文本文件
- [ ] **查询知识库**: 能够检索到上传的内容
- [ ] **错误处理**: 上传无效文件返回友好错误
- [ ] **性能测试**: 重复查询响应时间显著降低

**完整流程**:
```bash
# 1. 启动服务
python python/api_server.py

# 2. 健康检查
curl http://localhost:5000/api/ai/rag/health

# 3. 上传文档
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@product_manual.pdf" \
  -F "description=产品手册"

# 4. 查询知识库
curl -X POST http://localhost:5000/api/ai/query \
  -H "Content-Type: application/json" \
  -d '{"query": "如何使用产品？"}'

# 5. 测试错误处理
curl -X POST http://localhost:5000/api/ai/documents \
  -F "file=@encrypted.pdf"
```

---

## 📊 性能基准测试

### 查询性能

- [ ] **首次查询**: < 200ms
- [ ] **缓存命中**: < 10ms
- [ ] **并发查询**: 10 个并发请求无错误

**测试命令**:
```bash
# 使用 Apache Bench 测试
ab -n 100 -c 10 -p query.json -T application/json \
  http://localhost:5000/api/ai/query
```

### 存储效率

- [ ] **去重率**: 重复文档去重率 > 90%
- [ ] **向量文件大小**: 合理（约 1KB/向量）
- [ ] **元数据文件大小**: 合理（约 0.5KB/向量）

---

## 🔒 安全性检查

### 文件上传安全

- [ ] **文件类型白名单**: 只允许 PDF、DOCX、图片、文本
- [ ] **文件大小限制**: 拒绝 >10MB 文件
- [ ] **路径遍历防护**: 无法上传到其他目录
- [ ] **恶意文件处理**: 损坏的文件返回友好错误

### API 安全

- [ ] **认证机制**: 上传文档需要认证
- [ ] **速率限制**: 防止 API 滥用
- [ ] **错误信息**: 不泄露敏感信息

---

## 📝 日志检查

### 必需的日志

- [ ] **模型加载**: `[RAG] ✓ Embedding 模型加载成功`
- [ ] **文档上传**: `[RAG] ✓ 文档索引成功`
- [ ] **查询缓存**: `[RAG] 缓存命中` 或 `[RAG] 查询完成并缓存`
- [ ] **去重统计**: `[RAG] 去重后: X/Y 个唯一块`
- [ ] **错误日志**: 包含完整的堆栈信息

**检查日志**:
```bash
# 查看最近的日志
tail -f logs/app.log | grep "\[RAG\]"
```

---

## ✅ 交付前最终检查

### 代码质量

- [ ] **无语法错误**: `python -m py_compile python/ai_expert/*.py`
- [ ] **无 IDE 警告**: 检查 IDE 诊断信息
- [ ] **代码规范**: 遵循 Augment Code Rules
- [ ] **注释完整**: 关键函数有文档字符串

### 文档完整性

- [ ] **审计报告**: `docs/RAG功能生产环境审计报告.md`
- [ ] **优化方案**: `docs/RAG功能优化实施方案.md`
- [ ] **P1 总结**: `docs/P1级别问题修复总结.md`
- [ ] **完整总结**: `docs/RAG功能优化完整总结.md`
- [ ] **验证清单**: `docs/RAG功能交付验证清单.md` (本文档)

### 测试覆盖

- [ ] **P0-1 测试**: `test_p0_1_exception_handling.py`
- [ ] **P0-2 测试**: `test_p0_2_backup_mechanism.py`
- [ ] **P0-3 测试**: `test_p0_3_file_size_limit.py`
- [ ] **P1-1 测试**: `test_p1_1_health_check.py`
- [ ] **P1-2 测试**: `test_p1_2_deduplication.py`
- [ ] **P1-3 测试**: `test_p1_3_query_cache.py`

---

## 🎯 交付标准

### 必须满足（P0）

- ✅ 所有 P0 测试通过
- ✅ 异常处理完善
- ✅ 数据备份机制正常
- ✅ 文件大小限制生效

### 强烈建议（P1）

- ✅ 所有 P1 测试通过
- ✅ 健康检查端点可用
- ✅ 查询缓存生效
- ✅ 内容去重正常

### 综合评分

- ✅ 综合评分 ≥ 8.0/10
- ✅ 无阻塞性问题
- ✅ 文档完整

---

## 📞 问题排查

### 如果测试失败

1. **查看日志**: 检查错误信息和堆栈
2. **检查配置**: 确认所有配置正确
3. **重启服务**: 清理缓存后重启
4. **逐项验证**: 按照清单逐项检查

### 常见问题

**Q: 模型加载失败**
A: 检查网络连接，确保可以访问 `https://hf-mirror.com`

**Q: 向量文件损坏**
A: 检查 `.backup` 文件是否存在，手动恢复

**Q: 缓存不生效**
A: 检查日志，确认 `QueryCache` 已初始化

**Q: 去重不工作**
A: 检查元数据是否包含 `content_hash` 字段

---

## ✅ 签署确认

完成所有验证后，请在此签署：

- [ ] **P0 级别**: 全部通过 ✅
- [ ] **P1 级别**: 全部通过 ✅
- [ ] **集成测试**: 通过 ✅
- [ ] **性能测试**: 通过 ✅
- [ ] **安全检查**: 通过 ✅
- [ ] **文档完整**: 是 ✅

**验证人**: _______________
**日期**: _______________
**综合评分**: _____ / 10

---

## 🎉 交付

当所有检查项都通过后，RAG 功能即可交付给客户使用！

**祝贺！您已完成 RAG 功能的全面优化！** 🚀

