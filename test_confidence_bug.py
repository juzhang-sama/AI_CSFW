# -*- coding: utf-8 -*-
"""
测试 confidence 未定义的 Bug
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'python'))

from ai_expert.customer_info_extractor import CustomerInfoExtractor
from ai_expert.customer_memory import CustomerMemory
from ai_expert.database import AIExpertDatabase

# 初始化
db = AIExpertDatabase()
customer_memory = CustomerMemory(db)
extractor = CustomerInfoExtractor(customer_memory, intent_recognizer=None)

# 测试消息
test_messages = [
    "你在哪？",  # 可能匹配到预设问答
    "你好",      # 不会匹配到预设问答
    "今天天气怎么样？"  # 不会匹配到预设问答
]

print("=" * 70)
print("测试 CustomerInfoExtractor.analyze_and_update()")
print("=" * 70)

for msg in test_messages:
    print(f"\n测试消息: '{msg}'")
    try:
        result = extractor.analyze_and_update(
            session_id="测试客户",
            message=msg,
            customer_name="测试客户"
        )
        print(f"✅ 成功")
        print(f"   intent_level: {result.get('intent_level')}")
        print(f"   intent_confidence: {result.get('intent_confidence')}")
        print(f"   intent_keywords: {result.get('intent_keywords')}")
    except Exception as e:
        print(f"❌ 失败: {e}")
        import traceback
        traceback.print_exc()

print("\n" + "=" * 70)
print("测试完成")
print("=" * 70)

