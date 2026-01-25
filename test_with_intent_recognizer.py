# -*- coding: utf-8 -*-
"""
测试包含 IntentRecognizer 的完整流程
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'python'))

from ai_expert.customer_info_extractor import CustomerInfoExtractor
from ai_expert.customer_memory import CustomerMemory
from ai_expert.database import AIExpertDatabase
from ai_expert.intent_recognizer import IntentRecognizer
from ai_expert.deepseek_adapter import DeepSeekAdapter

# 初始化
db = AIExpertDatabase()
customer_memory = CustomerMemory(db)

# 模拟 API Key（不会真正调用）
api_key = "sk-test"
deepseek = DeepSeekAdapter(api_key)
intent_recognizer = IntentRecognizer(deepseek)

# 初始化提取器（带 IntentRecognizer）
extractor = CustomerInfoExtractor(customer_memory, intent_recognizer)

# 测试消息
test_messages = [
    "你好",
    "今天天气怎么样？",
    "你在哪？"  # 这个可能匹配到 high intent
]

print("=" * 70)
print("测试包含 IntentRecognizer 的完整流程")
print("=" * 70)

for msg in test_messages:
    print(f"\n{'='*70}")
    print(f"测试消息: '{msg}'")
    print(f"{'='*70}")
    
    try:
        # 测试 detect_purchase_intent_level
        print("\n[步骤 1] 测试 detect_purchase_intent_level...")
        intent_level, confidence, matched_keywords = extractor.detect_purchase_intent_level(msg)
        
        print(f"✅ 成功返回三个值:")
        print(f"   intent_level: {intent_level}")
        print(f"   confidence: {confidence}")
        print(f"   matched_keywords: {matched_keywords}")
        
        # 测试 analyze_and_update
        print("\n[步骤 2] 测试 analyze_and_update...")
        result = extractor.analyze_and_update(
            session_id="测试客户",
            message=msg,
            customer_name="测试客户"
        )
        
        print(f"✅ 成功返回结果:")
        print(f"   intent_level: {result.get('intent_level')}")
        print(f"   intent_confidence: {result.get('intent_confidence')}")
        print(f"   intent_keywords: {result.get('intent_keywords')}")
        
        # 检查是否有错误的字段名
        if 'confidence' in result:
            print(f"   ⚠️ 警告: 结果中包含 'confidence' 字段（应该是 'intent_confidence'）")
        
        print(f"\n✅ 测试通过")
        
    except NameError as e:
        print(f"\n❌ NameError: {e}")
        print(f"   这就是用户遇到的错误！")
        import traceback
        traceback.print_exc()
        
    except Exception as e:
        print(f"\n❌ 其他错误: {e}")
        import traceback
        traceback.print_exc()

print("\n" + "=" * 70)
print("测试完成")
print("=" * 70)

