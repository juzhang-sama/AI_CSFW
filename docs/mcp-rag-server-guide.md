# 🚀 MCP RAG Server 使用指南

> 将 dt-ai-helper 的 RAG 检索能力暴露为 MCP 工具，让 Augment 可以直接调用项目私有知识库。

---

## 📦 功能概览

| 工具名称 | 功能 | 使用场景 |
|----------|------|----------|
| `search_knowledge_base` | 向量检索知识库 | 查找产品信息、FAQ、操作指南 |
| `match_preset_qa` | 预设问答匹配 | 获取官方标准回答 |
| `analyze_kb_health` | 知识库健康度分析 | 检查向量数量、来源分布 |
| `get_retrieval_stats` | 检索质量统计 | 查看命中率、知识盲区 |

---

## ⚙️ 配置步骤

### 方法 1: 使用 Augment 设置 (推荐)

1. 打开 VS Code
2. 按 `Ctrl+Shift+P` 打开命令面板
3. 输入 `Augment: Open Settings`
4. 找到 **MCP Servers** 配置项
5. 添加以下配置:

```json
{
  "dt-ai-helper-rag": {
    "command": "python",
    "args": ["python/mcp_rag_server.py"],
    "cwd": "c:\\Users\\wzj\\Desktop\\liandao",
    "env": {
      "PYTHONIOENCODING": "utf-8"
    }
  }
}
```

### 方法 2: 使用配置文件

配置文件已创建在 `.augment/mcp-servers.json`，Augment 会自动读取。

---

## 🎯 使用示例

### 在 Augment 对话中直接使用

```
你: 帮我查一下知识库里关于"微信消息监听"的内容

Augment: [调用 search_knowledge_base]
找到 3 条相关结果:
1. [Score: 0.82] message_listener.py - 消息监听使用 pywinauto...
2. [Score: 0.75] wechat_auto.py - 监听新消息需要定时检查...
3. [Score: 0.68] README.md - 消息监听功能说明...
```

```
你: 用户问"你们的产品多少钱"，有没有预设回答？

Augment: [调用 match_preset_qa]
匹配成功！
官方标准回答: "我们的产品价格是..."
```

```
你: 分析一下知识库的健康度

Augment: [调用 analyze_kb_health]
知识库状态: 健康
- 总向量数: 1,234
- 向量维度: 384
- 来源分布:
  - product_manual.pdf: 456 chunks
  - faq.md: 234 chunks
  - ...
```

---

## 🔧 手动测试

```powershell
# 启动 MCP Server (调试模式)
cd c:\Users\wzj\Desktop\liandao
python python/mcp_rag_server.py

# 发送测试消息 (在另一个终端)
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' | python python/mcp_rag_server.py
```

---

## 📁 相关文件

| 文件 | 说明 |
|------|------|
| `python/mcp_rag_server.py` | MCP Server 主程序 |
| `.augment/mcp-servers.json` | MCP 配置文件 |
| `logs/mcp_rag_server.log` | 运行日志 |

---

## ❓ 常见问题

### Q: MCP Server 启动失败

**检查步骤**:
1. 确保 Python 虚拟环境已激活
2. 确保依赖已安装: `pip install sentence-transformers`
3. 检查日志: `logs/mcp_rag_server.log`

### Q: 检索结果为空

**可能原因**:
1. 知识库未初始化
2. 阈值过高

**解决方案**:
```powershell
# 检查知识库状态
python python/rag_debugger.py --analyze-kb
```

### Q: Augment 无法连接 MCP Server

**检查步骤**:
1. 重启 VS Code
2. 检查 MCP 配置路径是否正确
3. 确保 `cwd` 指向项目根目录

---

## 🔗 参考资料

- [MCP 协议规范](https://modelcontextprotocol.io/)
- [Augment MCP 文档](https://docs.augmentcode.com/mcp)

