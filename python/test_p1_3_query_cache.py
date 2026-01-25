#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P1-3 查询缓存功能测试脚本
测试 LRU 缓存和 TTL 过期机制
"""

import os
import sys
import time

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def print_test_header(test_name):
    """打印测试标题"""
    print("\n" + "="*60)
    print(f"测试: {test_name}")
    print("="*60)

def print_result(success, message):
    """打印测试结果"""
    status = "✅ 通过" if success else "❌ 失败"
    print(f"{status}: {message}")

def test_cache_initialization():
    """测试缓存初始化"""
    print_test_header("缓存初始化")
    
    try:
        from ai_expert.knowledge_base_manager import QueryCache
        
        cache = QueryCache(max_size=100, ttl_seconds=300)
        
        if cache.max_size == 100 and cache.ttl == 300:
            print_result(True, "缓存初始化成功")
            print(f"  最大容量: {cache.max_size}")
            print(f"  TTL: {cache.ttl} 秒")
        else:
            print_result(False, "缓存参数不正确")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_cache_set_get():
    """测试缓存存取"""
    print_test_header("缓存存取")
    
    try:
        from ai_expert.knowledge_base_manager import QueryCache
        
        cache = QueryCache()
        
        # 设置缓存
        test_query = "测试查询"
        test_result = [{"content": "测试结果", "score": 0.9}]
        cache.set(test_query, 3, 0, test_result)
        
        # 获取缓存
        cached = cache.get(test_query, 3, 0)
        
        if cached == test_result:
            print_result(True, "缓存存取正常")
        else:
            print_result(False, f"缓存结果不匹配: {cached}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_cache_miss():
    """测试缓存未命中"""
    print_test_header("缓存未命中")
    
    try:
        from ai_expert.knowledge_base_manager import QueryCache
        
        cache = QueryCache()
        
        # 获取不存在的缓存
        cached = cache.get("不存在的查询", 3, 0)
        
        if cached is None:
            print_result(True, "缓存未命中返回 None")
        else:
            print_result(False, f"应该返回 None，实际返回: {cached}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_cache_ttl():
    """测试 TTL 过期"""
    print_test_header("TTL 过期")
    
    try:
        from ai_expert.knowledge_base_manager import QueryCache
        
        # 创建 TTL 为 1 秒的缓存
        cache = QueryCache(ttl_seconds=1)
        
        test_query = "TTL测试"
        test_result = [{"content": "测试"}]
        cache.set(test_query, 3, 0, test_result)
        
        # 立即获取应该成功
        cached = cache.get(test_query, 3, 0)
        if cached != test_result:
            print_result(False, "立即获取失败")
            return
        
        print("  等待 2 秒...")
        time.sleep(2)
        
        # 2 秒后应该过期
        cached = cache.get(test_query, 3, 0)
        if cached is None:
            print_result(True, "TTL 过期机制正常")
        else:
            print_result(False, "缓存未过期")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_cache_lru():
    """测试 LRU 淘汰"""
    print_test_header("LRU 淘汰")
    
    try:
        from ai_expert.knowledge_base_manager import QueryCache
        
        # 创建最大容量为 3 的缓存
        cache = QueryCache(max_size=3)
        
        # 添加 3 个条目
        for i in range(3):
            cache.set(f"query_{i}", 3, 0, [{"content": f"result_{i}"}])
        
        # 验证都存在
        all_exist = all(cache.get(f"query_{i}", 3, 0) is not None for i in range(3))
        if not all_exist:
            print_result(False, "初始缓存设置失败")
            return
        
        # 添加第 4 个条目，应该淘汰最旧的
        cache.set("query_3", 3, 0, [{"content": "result_3"}])
        
        # query_0 应该被淘汰
        if cache.get("query_0", 3, 0) is None:
            print_result(True, "LRU 淘汰机制正常")
            print("  最旧的条目已被淘汰")
        else:
            print_result(False, "LRU 淘汰失败")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_kb_manager_cache():
    """测试 KnowledgeBaseManager 集成缓存"""
    print_test_header("KnowledgeBaseManager 缓存集成")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        
        # 检查缓存是否初始化
        if hasattr(kb, 'query_cache'):
            print_result(True, "KnowledgeBaseManager 已集成缓存")
            print(f"  缓存容量: {kb.query_cache.max_size}")
            print(f"  TTL: {kb.query_cache.ttl} 秒")
        else:
            print_result(False, "KnowledgeBaseManager 未集成缓存")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P1-3 查询缓存功能测试".center(60, "="))
    print("\n本测试验证 LRU 缓存和 TTL 过期机制")
    
    # 运行测试
    test_cache_initialization()
    test_cache_set_get()
    test_cache_miss()
    test_cache_ttl()
    test_cache_lru()
    test_kb_manager_cache()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 测试说明:")
    print("  ✅ 缓存初始化 - 验证参数设置")
    print("  ✅ 缓存存取 - 验证基本功能")
    print("  ✅ 缓存未命中 - 验证返回 None")
    print("  ✅ TTL 过期 - 验证时间过期机制")
    print("  ✅ LRU 淘汰 - 验证容量限制")
    print("  ✅ 集成测试 - 验证 KnowledgeBaseManager 集成")

if __name__ == '__main__':
    main()

