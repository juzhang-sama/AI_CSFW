# -*- coding: utf-8 -*-
"""
RAG 调试器 - 用于测试和分析 RAG 系统的检索效果

功能:
1. 测试单个查询的检索结果
2. 批量测试检索质量
3. 分析知识库健康度
4. 测试预设问答匹配
5. 生成检索质量报告

使用方式:
    python python/rag_debugger.py --query "你们的产品多少钱"
    python python/rag_debugger.py --test-file test_queries.json
    python python/rag_debugger.py --analyze-kb
    python python/rag_debugger.py --test-preset --query "价格是多少"
"""

import os
import sys
import json
import argparse
from datetime import datetime
from typing import List, Dict, Optional
from colorama import init, Fore, Style

# 初始化 colorama
init()

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# 延迟导入，避免启动时报错
def get_kb_manager():
    """延迟加载 KnowledgeBaseManager"""
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        return KnowledgeBaseManager()
    except Exception as e:
        print(f"{Fore.RED}❌ 无法加载 KnowledgeBaseManager: {e}{Style.RESET_ALL}")
        return None

def get_database():
    """延迟加载 Database"""
    try:
        from ai_expert.database import AIExpertDatabase
        return AIExpertDatabase()
    except Exception as e:
        print(f"{Fore.RED}❌ 无法加载 Database: {e}{Style.RESET_ALL}")
        return None

def get_embedding_model():
    """延迟加载 Embedding 模型"""
    try:
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
        return model
    except Exception as e:
        print(f"{Fore.YELLOW}⚠️ 无法加载 Embedding 模型: {e}{Style.RESET_ALL}")
        return None


class RAGDebugger:
    """RAG 调试器"""
    
    def __init__(self):
        self.kb_manager = None
        self.db = None
        self.embedding_model = None
        
    def _ensure_kb_manager(self):
        if self.kb_manager is None:
            self.kb_manager = get_kb_manager()
        return self.kb_manager is not None
    
    def _ensure_database(self):
        if self.db is None:
            self.db = get_database()
        return self.db is not None
    
    def _ensure_embedding_model(self):
        if self.embedding_model is None:
            self.embedding_model = get_embedding_model()
        return self.embedding_model is not None

    def test_query(self, query: str, top_k: int = 5, threshold: float = 0.0) -> List[Dict]:
        """
        测试单个查询的检索结果
        
        Args:
            query: 查询文本
            top_k: 返回结果数量
            threshold: 相似度阈值 (设为0显示所有结果)
        """
        if not self._ensure_kb_manager():
            return []
        
        print(f"\n{Fore.CYAN}{'='*60}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}🔍 测试查询: {query}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}{'='*60}{Style.RESET_ALL}\n")
        
        # 执行检索
        results = self.kb_manager.search(
            query=query,
            bound_prompt_id=None,  # 不限制 prompt_id
            top_k=top_k,
            threshold=threshold
        )
        
        if not results:
            print(f"{Fore.YELLOW}⚠️ 未检索到任何结果{Style.RESET_ALL}")
            print(f"   可能原因:")
            print(f"   1. 知识库为空")
            print(f"   2. 阈值过高 (当前: {threshold})")
            print(f"   3. 查询与知识库内容不相关")
            return []
        
        print(f"{Fore.GREEN}✅ 检索到 {len(results)} 条结果:{Style.RESET_ALL}\n")
        
        for i, res in enumerate(results, 1):
            score = res.get('score', 0)
            source = res.get('source', 'Unknown')
            content = res.get('content', '')[:200]  # 截断显示
            
            # 根据分数着色
            if score >= 0.5:
                score_color = Fore.GREEN
            elif score >= 0.35:
                score_color = Fore.YELLOW
            else:
                score_color = Fore.RED
            
            print(f"  {Fore.WHITE}[{i}]{Style.RESET_ALL} "
                  f"Score: {score_color}{score:.4f}{Style.RESET_ALL} | "
                  f"Source: {Fore.BLUE}{source}{Style.RESET_ALL}")
            print(f"      Content: {content}...")
            print()
        
        return results

    def test_preset_qa(self, query: str, prompt_id: int = 1) -> Optional[str]:
        """测试预设问答匹配"""
        if not self._ensure_database():
            return None
        if not self._ensure_embedding_model():
            print(f"{Fore.YELLOW}⚠️ 无 Embedding 模型，仅测试关键词匹配{Style.RESET_ALL}")

        print(f"\n{Fore.CYAN}{'='*60}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}🎯 测试预设问答匹配: {query}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}{'='*60}{Style.RESET_ALL}\n")

        # 调用匹配方法
        result = self.db.match_preset_answer(
            prompt_id=prompt_id,
            question=query,
            deepseek_adapter=None,  # 不使用 LLM 兜底
            embedding_model=self.embedding_model
        )

        if result:
            print(f"{Fore.GREEN}✅ 匹配成功!{Style.RESET_ALL}")
            print(f"   回答: {result[:200]}...")
        else:
            print(f"{Fore.YELLOW}⚠️ 未匹配到预设问答{Style.RESET_ALL}")

        return result

    def analyze_knowledge_base(self):
        """分析知识库健康度"""
        if not self._ensure_kb_manager():
            return

        print(f"\n{Fore.CYAN}{'='*60}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}📊 知识库健康度分析{Style.RESET_ALL}")
        print(f"{Fore.CYAN}{'='*60}{Style.RESET_ALL}\n")

        # 获取向量存储统计
        vector_store = self.kb_manager.vector_store

        if vector_store.vectors is None or len(vector_store.vectors) == 0:
            print(f"{Fore.YELLOW}⚠️ 知识库为空{Style.RESET_ALL}")
            return

        total_vectors = len(vector_store.vectors)
        total_metadata = len(vector_store.metadata)

        print(f"  📦 总向量数: {Fore.GREEN}{total_vectors}{Style.RESET_ALL}")
        print(f"  📋 元数据数: {Fore.GREEN}{total_metadata}{Style.RESET_ALL}")

        # 统计来源分布
        sources = {}
        for meta in vector_store.metadata:
            source = meta.get('source', 'Unknown')
            sources[source] = sources.get(source, 0) + 1

        print(f"\n  📁 来源分布:")
        for source, count in sorted(sources.items(), key=lambda x: -x[1]):
            print(f"     - {source}: {count} chunks")

        # 检查向量维度
        if vector_store.vectors is not None:
            dim = vector_store.vectors.shape[1]
            print(f"\n  📐 向量维度: {dim}")

    def batch_test(self, test_file: str, threshold: float = 0.35):
        """批量测试检索质量"""
        if not os.path.exists(test_file):
            print(f"{Fore.RED}❌ 测试文件不存在: {test_file}{Style.RESET_ALL}")
            return

        with open(test_file, 'r', encoding='utf-8') as f:
            test_cases = json.load(f)

        print(f"\n{Fore.CYAN}{'='*60}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}📋 批量测试 ({len(test_cases)} 个用例){Style.RESET_ALL}")
        print(f"{Fore.CYAN}{'='*60}{Style.RESET_ALL}\n")

        results = {'hit': 0, 'miss': 0, 'details': []}

        for i, case in enumerate(test_cases, 1):
            query = case.get('query', '')
            expected = case.get('expected_source', None)

            search_results = self.kb_manager.search(query, top_k=3, threshold=threshold)

            hit = False
            if search_results:
                if expected:
                    hit = any(expected in r.get('source', '') for r in search_results)
                else:
                    hit = True

            status = f"{Fore.GREEN}✅{Style.RESET_ALL}" if hit else f"{Fore.RED}❌{Style.RESET_ALL}"
            print(f"  [{i}] {status} {query[:40]}...")

            if hit:
                results['hit'] += 1
            else:
                results['miss'] += 1

            results['details'].append({
                'query': query,
                'hit': hit,
                'results': search_results
            })

        # 汇总
        total = results['hit'] + results['miss']
        hit_rate = results['hit'] / total * 100 if total > 0 else 0

        print(f"\n{Fore.CYAN}📊 汇总:{Style.RESET_ALL}")
        print(f"   命中率: {Fore.GREEN}{hit_rate:.1f}%{Style.RESET_ALL} ({results['hit']}/{total})")

        return results


def main():
    parser = argparse.ArgumentParser(description='RAG 调试器')
    parser.add_argument('--query', type=str, help='测试单个查询')
    parser.add_argument('--top-k', type=int, default=5, help='返回结果数量')
    parser.add_argument('--threshold', type=float, default=0.0, help='相似度阈值')
    parser.add_argument('--test-preset', action='store_true', help='测试预设问答匹配')
    parser.add_argument('--prompt-id', type=int, default=1, help='Prompt ID (用于预设问答)')
    parser.add_argument('--analyze-kb', action='store_true', help='分析知识库健康度')
    parser.add_argument('--test-file', type=str, help='批量测试文件 (JSON)')

    args = parser.parse_args()

    debugger = RAGDebugger()

    if args.analyze_kb:
        debugger.analyze_knowledge_base()
    elif args.test_file:
        debugger.batch_test(args.test_file, args.threshold)
    elif args.query:
        if args.test_preset:
            debugger.test_preset_qa(args.query, args.prompt_id)
        else:
            debugger.test_query(args.query, args.top_k, args.threshold)
    else:
        parser.print_help()


if __name__ == '__main__':
    main()

