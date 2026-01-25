# -*- coding: utf-8 -*-
"""
测试完整的 AI 生成流程
模拟未匹配到预设问答时的情况
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'python'))

# 模拟配置
os.environ['DEEPSEEK_API_KEY'] = 'sk-test'

from ai_expert.customer_info_extractor import CustomerInfoExtractor
from ai_expert.customer_memory import CustomerMemory
from ai_expert.database import AIExpertDatabase
from ai_expert.enhanced_prompt_builder import EnhancedPromptBuilder

# 初始化
db = AIExpertDatabase()
customer_memory = CustomerMemory(db)
info_extractor = CustomerInfoExtractor(customer_memory, intent_recognizer=None)
prompt_builder = EnhancedPromptBuilder()

# 测试消息（不会匹配到预设问答）
test_messages = [
    "你好",
    "今天天气怎么样？",
    "在吗？"
]

print("=" * 70)
print("测试完整的 AI 生成流程（未匹配到预设问答）")
print("=" * 70)

# 模拟配置
system_prompt_config = {
    'role_definition': '你是一名专业的销售顾问',
    'business_logic': '帮助客户解决问题',
    'tone_style': 'professional',
    'reply_length': 'medium',
    'emoji_usage': 'occasional',
    'knowledge_base': [],
    'forbidden_words': []
}

for msg in test_messages:
    print(f"\n{'='*70}")
    print(f"测试消息: '{msg}'")
    print(f"{'='*70}")
    
    try:
        # 测试客户信息分析
        print("\n[步骤 1] 测试客户信息分析...")
        customer_analysis = info_extractor.analyze_and_update(
            session_id="测试客户",
            message=msg,
            customer_name="测试客户"
        )
        
        print(f"✅ 客户信息分析成功")
        print(f"   intent_level: {customer_analysis.get('intent_level')}")
        print(f"   intent_confidence: {customer_analysis.get('intent_confidence')}")
        print(f"   intent_keywords: {customer_analysis.get('intent_keywords')}")
        
        # 检查是否有 confidence 字段（错误的字段名）
        if 'confidence' in customer_analysis:
            print(f"   ⚠️ 警告: 发现 'confidence' 字段（应该是 'intent_confidence'）")
        
        # 测试构建 System Prompt
        print("\n[步骤 2] 测试构建 System Prompt...")
        system_prompt = prompt_builder.build_system_prompt(
            config=system_prompt_config,
            customer_memory=None,
            conversation_stage=None,
            customer_intent=None,
            objection_type=None,
            stage_guidance=None,
            customer_analysis=customer_analysis
        )
        
        print(f"✅ System Prompt 构建成功（长度: {len(system_prompt)} 字符）")
        
        # 检查 System Prompt 中是否有未替换的变量
        if '{confidence}' in system_prompt:
            print(f"   ❌ 错误: System Prompt 中包含未替换的 {{confidence}} 变量！")
            print(f"   相关内容:")
            for line in system_prompt.split('\n'):
                if 'confidence' in line.lower():
                    print(f"      {line}")
        
        print(f"\n✅ 测试通过")
        
    except NameError as e:
        print(f"\n❌ NameError: {e}")
        import traceback
        traceback.print_exc()
        
    except Exception as e:
        print(f"\n❌ 其他错误: {e}")
        import traceback
        traceback.print_exc()

print("\n" + "=" * 70)
print("测试完成")
print("=" * 70)

