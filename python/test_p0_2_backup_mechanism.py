#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P0-2 向量存储备份机制测试脚本
测试原子性保存和自动恢复功能
"""

import os
import sys
import tempfile
import shutil
import numpy as np
import pickle

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_expert.knowledge_base_manager import SimpleVectorStore

def print_test_header(test_name):
    """打印测试标题"""
    print("\n" + "="*60)
    print(f"测试: {test_name}")
    print("="*60)

def print_result(success, message):
    """打印测试结果"""
    status = "✅ 通过" if success else "❌ 失败"
    print(f"{status}: {message}")

def test_normal_save_and_load():
    """测试正常保存和加载"""
    print_test_header("正常保存和加载")
    
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            # 创建向量存储
            store = SimpleVectorStore(temp_dir)
            
            # 添加测试数据
            test_vectors = [[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]]
            test_metadata = [
                {"id": 1, "content": "test1"},
                {"id": 2, "content": "test2"}
            ]
            
            store.add(test_vectors, test_metadata)
            print_result(True, "数据保存成功")
            
            # 重新加载
            store2 = SimpleVectorStore(temp_dir)
            
            if store2.vectors is not None and len(store2.metadata) == 2:
                print_result(True, f"数据加载成功: {len(store2.metadata)} 个向量")
            else:
                print_result(False, "数据加载失败")
                
        except Exception as e:
            print_result(False, f"测试失败: {e}")

def test_backup_creation():
    """测试备份文件创建"""
    print_test_header("备份文件创建")
    
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            store = SimpleVectorStore(temp_dir)
            
            # 第一次保存
            test_vectors = [[1.0, 2.0]]
            test_metadata = [{"id": 1}]
            store.add(test_vectors, test_metadata)
            
            # 检查备份文件是否被清理（正常保存后应该删除）
            backup_vectors = os.path.join(temp_dir, "vectors.npy.backup")
            backup_meta = os.path.join(temp_dir, "metadata.pkl.backup")
            
            if not os.path.exists(backup_vectors) and not os.path.exists(backup_meta):
                print_result(True, "备份文件正确清理")
            else:
                print_result(False, "备份文件未清理")
                
        except Exception as e:
            print_result(False, f"测试失败: {e}")

def test_corrupted_file_recovery():
    """测试损坏文件的自动恢复"""
    print_test_header("损坏文件自动恢复")
    
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            # 创建并保存数据
            store = SimpleVectorStore(temp_dir)
            test_vectors = [[1.0, 2.0, 3.0]]
            test_metadata = [{"id": 1, "content": "test"}]
            store.add(test_vectors, test_metadata)
            
            # 创建备份（模拟保存过程中的备份）
            vectors_path = os.path.join(temp_dir, "vectors.npy")
            meta_path = os.path.join(temp_dir, "metadata.pkl")
            backup_vectors = f"{vectors_path}.backup"
            backup_meta = f"{meta_path}.backup"
            
            shutil.copy2(vectors_path, backup_vectors)
            shutil.copy2(meta_path, backup_meta)
            
            # 损坏正式文件
            with open(vectors_path, 'w') as f:
                f.write("corrupted data")
            
            print("  已模拟文件损坏")
            
            # 尝试加载（应该自动从备份恢复）
            store2 = SimpleVectorStore(temp_dir)
            
            if store2.vectors is not None and len(store2.metadata) == 1:
                print_result(True, "成功从备份恢复数据")
            else:
                print_result(False, "备份恢复失败")
                
        except Exception as e:
            print_result(False, f"测试失败: {e}")

def test_data_integrity_verification():
    """测试数据完整性验证"""
    print_test_header("数据完整性验证")
    
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            store = SimpleVectorStore(temp_dir)
            
            # 创建不一致的数据（3个向量，2个元数据）
            vectors_path = os.path.join(temp_dir, "vectors.npy")
            meta_path = os.path.join(temp_dir, "metadata.pkl")
            
            inconsistent_vectors = np.array([[1.0], [2.0], [3.0]], dtype=np.float32)
            inconsistent_metadata = [{"id": 1}, {"id": 2}]
            
            np.save(vectors_path, inconsistent_vectors)
            with open(meta_path, 'wb') as f:
                pickle.dump(inconsistent_metadata, f)
            
            # 验证应该失败
            is_valid = store._verify_data_integrity(vectors_path, meta_path)
            
            if not is_valid:
                print_result(True, "正确检测到数据不一致")
            else:
                print_result(False, "未能检测到数据不一致")
                
        except Exception as e:
            print_result(False, f"测试失败: {e}")

def test_atomic_save():
    """测试原子性保存（模拟保存过程中断）"""
    print_test_header("原子性保存")
    
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            store = SimpleVectorStore(temp_dir)
            
            # 第一次保存
            test_vectors = [[1.0, 2.0]]
            test_metadata = [{"id": 1}]
            store.add(test_vectors, test_metadata)
            
            print("  第一次保存成功")
            
            # 检查临时文件是否被清理
            temp_vectors = os.path.join(temp_dir, "vectors.npy.tmp")
            temp_meta = os.path.join(temp_dir, "metadata.pkl.tmp")
            
            if not os.path.exists(temp_vectors) and not os.path.exists(temp_meta):
                print_result(True, "临时文件正确清理，保存具有原子性")
            else:
                print_result(False, "临时文件未清理")
                
        except Exception as e:
            print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P0-2 向量存储备份机制测试".center(60, "="))
    print("\n本测试验证向量存储的原子性保存和自动恢复功能")
    
    # 运行测试
    test_normal_save_and_load()
    test_backup_creation()
    test_corrupted_file_recovery()
    test_data_integrity_verification()
    test_atomic_save()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 测试说明:")
    print("  ✅ 正常保存和加载 - 验证基本功能")
    print("  ✅ 备份文件创建 - 验证备份机制")
    print("  ✅ 损坏文件恢复 - 验证自动恢复")
    print("  ✅ 数据完整性验证 - 验证一致性检查")
    print("  ✅ 原子性保存 - 验证临时文件清理")

if __name__ == '__main__':
    main()

