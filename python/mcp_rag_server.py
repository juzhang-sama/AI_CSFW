#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
MCP RAG Server - 将 RAG 检索能力暴露为 MCP 工具

功能:
1. search_knowledge_base - 向量检索知识库
2. match_preset_qa - 预设问答匹配
3. analyze_kb_health - 知识库健康度分析
4. get_retrieval_stats - 检索质量统计

使用方式:
1. 在 Augment 设置中添加此 MCP Server
2. 在对话中使用 @RAG 或直接调用工具

启动命令:
    python python/mcp_rag_server.py
"""

import os
import sys
import json
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.FileHandler('logs/mcp_rag_server.log', encoding='utf-8')]
)
logger = logging.getLogger('MCP-RAG')

# ============================================================
# MCP Protocol Constants
# ============================================================

MCP_VERSION = "2024-11-05"
SERVER_NAME = "dt-ai-helper-rag"
SERVER_VERSION = "1.0.0"

# ============================================================
# Lazy Loading for Heavy Dependencies
# ============================================================

_kb_manager = None
_database = None
_embedding_model = None

def get_kb_manager():
    """延迟加载 KnowledgeBaseManager"""
    global _kb_manager
    if _kb_manager is None:
        try:
            from ai_expert.knowledge_base_manager import KnowledgeBaseManager
            _kb_manager = KnowledgeBaseManager()
            logger.info("KnowledgeBaseManager loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load KnowledgeBaseManager: {e}")
    return _kb_manager

def get_database():
    """延迟加载 Database"""
    global _database
    if _database is None:
        try:
            from ai_expert.database import AIExpertDatabase
            _database = AIExpertDatabase()
            logger.info("Database loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Database: {e}")
    return _database

def get_embedding_model():
    """延迟加载 Embedding 模型"""
    global _embedding_model
    if _embedding_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _embedding_model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
            logger.info("Embedding model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Embedding model: {e}")
    return _embedding_model

# ============================================================
# MCP Tool Definitions
# ============================================================

TOOLS = [
    {
        "name": "search_knowledge_base",
        "description": "搜索项目知识库，返回与查询最相关的文档片段。用于查找产品信息、FAQ、操作指南等。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "搜索查询，例如：'微信消息监听失败怎么处理'"
                },
                "top_k": {
                    "type": "integer",
                    "description": "返回结果数量，默认 3",
                    "default": 3
                },
                "threshold": {
                    "type": "number",
                    "description": "相似度阈值 (0-1)，默认 0.35",
                    "default": 0.35
                },
                "prompt_id": {
                    "type": "integer",
                    "description": "限定搜索范围的 Prompt ID，可选"
                }
            },
            "required": ["query"]
        }
    },
    {
        "name": "match_preset_qa",
        "description": "匹配预设问答库，返回官方标准回答。适用于常见问题如价格、功能介绍等。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "question": {
                    "type": "string",
                    "description": "用户问题，例如：'你们的产品多少钱'"
                },
                "prompt_id": {
                    "type": "integer",
                    "description": "AI专家配置ID，默认 1",
                    "default": 1
                }
            },
            "required": ["question"]
        }
    },
    {
        "name": "analyze_kb_health",
        "description": "分析知识库健康度，返回向量数量、来源分布、潜在问题等统计信息。",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "get_retrieval_stats",
        "description": "获取 RAG 检索质量统计，包括命中率、知识盲区、高频查询等。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "days": {
                    "type": "integer",
                    "description": "统计天数，默认 7",
                    "default": 7
                }
            },
            "required": []
        }
    }
]

# ============================================================
# Tool Implementations
# ============================================================

def tool_search_knowledge_base(args: Dict) -> Dict:
    """搜索知识库"""
    query = args.get("query", "")
    top_k = args.get("top_k", 3)
    threshold = args.get("threshold", 0.35)
    prompt_id = args.get("prompt_id")

    kb = get_kb_manager()
    if kb is None:
        return {"error": "知识库管理器未初始化", "results": []}

    try:
        results = kb.search(
            query=query,
            bound_prompt_id=prompt_id,
            top_k=top_k,
            threshold=threshold
        )

        formatted = []
        for r in results:
            formatted.append({
                "content": r.get("content", "")[:500],
                "score": round(r.get("score", 0), 4),
                "source": r.get("source", "Unknown")
            })

        logger.info(f"Search: '{query}' -> {len(formatted)} results")
        return {
            "query": query,
            "results": formatted,
            "total": len(formatted)
        }
    except Exception as e:
        logger.error(f"Search error: {e}")
        return {"error": str(e), "results": []}


def tool_match_preset_qa(args: Dict) -> Dict:
    """匹配预设问答"""
    question = args.get("question", "")
    prompt_id = args.get("prompt_id", 1)

    db = get_database()
    model = get_embedding_model()

    if db is None:
        return {"error": "数据库未初始化", "matched": False}

    try:
        result = db.match_preset_answer(
            prompt_id=prompt_id,
            question=question,
            deepseek_adapter=None,
            embedding_model=model
        )

        if result:
            logger.info(f"Preset QA matched: '{question}'")
            return {
                "matched": True,
                "question": question,
                "answer": result
            }
        else:
            return {
                "matched": False,
                "question": question,
                "message": "未找到匹配的预设问答"
            }
    except Exception as e:
        logger.error(f"Preset QA error: {e}")
        return {"error": str(e), "matched": False}


def tool_analyze_kb_health(args: Dict) -> Dict:
    """分析知识库健康度"""
    kb = get_kb_manager()
    if kb is None:
        return {"error": "知识库管理器未初始化"}

    try:
        vector_store = kb.vector_store

        if vector_store.vectors is None or len(vector_store.vectors) == 0:
            return {
                "status": "empty",
                "message": "知识库为空",
                "total_vectors": 0
            }

        total = len(vector_store.vectors)
        sources = {}
        for meta in vector_store.metadata:
            src = meta.get("source", "Unknown")
            sources[src] = sources.get(src, 0) + 1

        return {
            "status": "healthy",
            "total_vectors": total,
            "vector_dimension": vector_store.vectors.shape[1],
            "sources": sources,
            "top_sources": sorted(sources.items(), key=lambda x: -x[1])[:5]
        }
    except Exception as e:
        logger.error(f"KB health error: {e}")
        return {"error": str(e)}


def tool_get_retrieval_stats(args: Dict) -> Dict:
    """获取检索统计"""
    days = args.get("days", 7)

    db = get_database()
    if db is None:
        return {"error": "数据库未初始化"}

    try:
        stats = db.get_rag_retrieval_stats(days=days)
        return stats
    except Exception as e:
        logger.error(f"Stats error: {e}")
        return {"error": str(e)}


# Tool dispatcher
TOOL_HANDLERS = {
    "search_knowledge_base": tool_search_knowledge_base,
    "match_preset_qa": tool_match_preset_qa,
    "analyze_kb_health": tool_analyze_kb_health,
    "get_retrieval_stats": tool_get_retrieval_stats,
}


# ============================================================
# MCP Protocol Handlers
# ============================================================

def handle_initialize(params: Dict) -> Dict:
    """处理 initialize 请求"""
    return {
        "protocolVersion": MCP_VERSION,
        "capabilities": {
            "tools": {"listChanged": False}
        },
        "serverInfo": {
            "name": SERVER_NAME,
            "version": SERVER_VERSION
        }
    }


def handle_tools_list(params: Dict) -> Dict:
    """处理 tools/list 请求"""
    return {"tools": TOOLS}


def handle_tools_call(params: Dict) -> Dict:
    """处理 tools/call 请求"""
    tool_name = params.get("name", "")
    arguments = params.get("arguments", {})

    handler = TOOL_HANDLERS.get(tool_name)
    if handler is None:
        return {
            "content": [{"type": "text", "text": f"Unknown tool: {tool_name}"}],
            "isError": True
        }

    try:
        result = handler(arguments)
        return {
            "content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False, indent=2)}],
            "isError": False
        }
    except Exception as e:
        logger.error(f"Tool call error: {e}")
        return {
            "content": [{"type": "text", "text": f"Error: {str(e)}"}],
            "isError": True
        }


def process_message(message: Dict) -> Optional[Dict]:
    """处理 MCP 消息"""
    method = message.get("method", "")
    params = message.get("params", {})
    msg_id = message.get("id")

    result = None

    if method == "initialize":
        result = handle_initialize(params)
    elif method == "tools/list":
        result = handle_tools_list(params)
    elif method == "tools/call":
        result = handle_tools_call(params)
    elif method == "notifications/initialized":
        return None  # 通知不需要响应
    else:
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"}
        }

    if result is not None and msg_id is not None:
        return {"jsonrpc": "2.0", "id": msg_id, "result": result}

    return None


# ============================================================
# Main Loop (stdio transport)
# ============================================================

def main():
    """MCP Server 主循环 - 使用 stdio 传输"""
    # 确保日志目录存在
    os.makedirs("logs", exist_ok=True)

    logger.info(f"Starting {SERVER_NAME} v{SERVER_VERSION}")
    print(f"MCP RAG Server started: {SERVER_NAME} v{SERVER_VERSION}", file=sys.stderr)

    # 读取 stdin，处理 JSON-RPC 消息
    while True:
        try:
            line = sys.stdin.readline()
            if not line:
                break

            line = line.strip()
            if not line:
                continue

            # 解析 JSON-RPC 消息
            try:
                message = json.loads(line)
            except json.JSONDecodeError as e:
                logger.error(f"Invalid JSON: {e}")
                continue

            # 处理消息
            response = process_message(message)

            # 发送响应
            if response:
                response_str = json.dumps(response, ensure_ascii=False)
                print(response_str, flush=True)
                logger.info(f"Response sent: {response.get('id')}")

        except KeyboardInterrupt:
            logger.info("Server stopped by user")
            break
        except Exception as e:
            logger.error(f"Error in main loop: {e}")
            continue

    logger.info("Server shutdown")


if __name__ == "__main__":
    main()

