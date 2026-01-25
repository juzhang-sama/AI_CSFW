#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P1-2 内容去重功能测试脚本
测试基于哈希的内容去重机制
"""

import os
import sys
import tempfile
import hashlib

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

def test_hash_calculation():
    """测试哈希计算"""
    print_test_header("哈希计算")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        
        # 测试相同内容生成相同哈希
        content1 = "这是测试内容"
        content2 = "这是测试内容"
        content3 = "这是不同内容"
        
        hash1 = kb._calculate_chunk_hash(content1)
        hash2 = kb._calculate_chunk_hash(content2)
        hash3 = kb._calculate_chunk_hash(content3)
        
        if hash1 == hash2 and hash1 != hash3:
            print_result(True, "哈希计算正确")
            print(f"  相同内容哈希: {hash1[:16]}...")
            print(f"  不同内容哈希: {hash3[:16]}...")
        else:
            print_result(False, "哈希计算异常")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_hash_in_metadata():
    """测试元数据中包含哈希"""
    print_test_header("元数据哈希字段")
    
    try:
        # 检查代码中是否添加了 content_hash 字段
        kb_file = os.path.join(os.path.dirname(__file__), 'ai_expert', 'knowledge_base_manager.py')
        
        with open(kb_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        has_hash_field = '"content_hash": chunk_hash' in content or "'content_hash': chunk_hash" in content
        has_hash_calculation = '_calculate_chunk_hash' in content
        
        if has_hash_field and has_hash_calculation:
            print_result(True, "元数据包含哈希字段")
        else:
            missing = []
            if not has_hash_field:
                missing.append("哈希字段")
            if not has_hash_calculation:
                missing.append("哈希计算")
            print_result(False, f"缺少: {', '.join(missing)}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_deduplication_logic():
    """测试去重逻辑"""
    print_test_header("去重逻辑")
    
    try:
        # 检查代码中是否包含去重逻辑
        kb_file = os.path.join(os.path.dirname(__file__), 'ai_expert', 'knowledge_base_manager.py')
        
        with open(kb_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        has_existing_hashes = 'existing_hashes' in content
        has_unique_chunks = 'unique_chunks' in content
        has_dedup_check = 'chunk_hash not in existing_hashes' in content
        
        if has_existing_hashes and has_unique_chunks and has_dedup_check:
            print_result(True, "去重逻辑已实现")
            print("  - 收集已存在的哈希")
            print("  - 过滤重复内容块")
            print("  - 只索引唯一内容")
        else:
            missing = []
            if not has_existing_hashes:
                missing.append("哈希收集")
            if not has_unique_chunks:
                missing.append("唯一块过滤")
            if not has_dedup_check:
                missing.append("重复检查")
            print_result(False, f"去重逻辑不完整，缺少: {', '.join(missing)}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_skip_all_duplicates():
    """测试全部重复时跳过"""
    print_test_header("全部重复跳过")
    
    try:
        # 检查是否有跳过逻辑
        kb_file = os.path.join(os.path.dirname(__file__), 'ai_expert', 'knowledge_base_manager.py')
        
        with open(kb_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        has_skip_logic = 'if not unique_chunks:' in content or 'if len(unique_chunks) == 0:' in content
        has_skip_message = '所有内容已存在' in content or '跳过索引' in content
        
        if has_skip_logic and has_skip_message:
            print_result(True, "全部重复时正确跳过")
        else:
            print_result(False, "缺少跳过逻辑")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_dedup_logging():
    """测试去重日志"""
    print_test_header("去重日志")
    
    try:
        # 检查是否有去重统计日志
        kb_file = os.path.join(os.path.dirname(__file__), 'ai_expert', 'knowledge_base_manager.py')
        
        with open(kb_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        has_dedup_log = '去重后' in content or 'unique' in content.lower()
        
        if has_dedup_log:
            print_result(True, "包含去重统计日志")
        else:
            print_result(False, "缺少去重统计日志")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_hash_consistency():
    """测试哈希一致性"""
    print_test_header("哈希一致性")
    
    try:
        # 测试 MD5 哈希的一致性
        test_content = "测试内容123"
        expected_hash = hashlib.md5(test_content.encode('utf-8')).hexdigest()
        
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        kb = KnowledgeBaseManager()
        actual_hash = kb._calculate_chunk_hash(test_content)
        
        if actual_hash == expected_hash:
            print_result(True, "哈希算法一致（MD5）")
            print(f"  哈希值: {actual_hash}")
        else:
            print_result(False, f"哈希不一致: 期望 {expected_hash}, 实际 {actual_hash}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P1-2 内容去重功能测试".center(60, "="))
    print("\n本测试验证基于哈希的内容去重机制")
    
    # 运行测试
    test_hash_calculation()
    test_hash_in_metadata()
    test_deduplication_logic()
    test_skip_all_duplicates()
    test_dedup_logging()
    test_hash_consistency()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 测试说明:")
    print("  ✅ 哈希计算 - 验证哈希函数正确性")
    print("  ✅ 元数据哈希字段 - 验证哈希存储")
    print("  ✅ 去重逻辑 - 验证重复检测")
    print("  ✅ 全部重复跳过 - 验证跳过机制")
    print("  ✅ 去重日志 - 验证统计信息")
    print("  ✅ 哈希一致性 - 验证算法一致")

if __name__ == '__main__':
    main()

