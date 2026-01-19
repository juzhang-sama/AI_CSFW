# -*- coding: utf-8 -*-
"""
Query Direction Classifier
查询方向分类器

在预设问答匹配之前，判断用户是在"询问信息"还是"提供信息"
这是 Agentic RAG 架构中的关键"意图预判层"

核心思想：
- 不是匹配"电话"这个词，而是匹配"谁的电话"这个意图模式
- "我的电话是XXX" → 提供信息 → 跳过预设问答
- "你们的电话是多少" → 询问信息 → 走预设问答匹配
"""

import re
from enum import Enum
from typing import Optional, Tuple


class QueryDirection(Enum):
    """查询方向枚举"""
    ASKING_INFO = "asking_info"       # 用户在询问信息
    PROVIDING_INFO = "providing_info"  # 用户在提供自己的信息
    UNKNOWN = "unknown"                # 不确定


class QueryDirectionClassifier:
    """
    查询方向分类器
    
    使用两阶段策略：
    1. 规则快速预判（0 Token，<1ms）
    2. LLM意图确认（仅对"unknown"情况，消耗少量Token）
    """
    
    def __init__(self, deepseek_adapter=None):
        """
        初始化分类器
        
        Args:
            deepseek_adapter: DeepSeek适配器，用于LLM兜底判断
        """
        self.deepseek = deepseek_adapter
        self._init_patterns()
    
    def _init_patterns(self):
        """初始化匹配模式"""
        # ========== 提供信息的模式 ==========
        self.providing_patterns = [
            # "我的" + 信息词
            r"我的?(电话|手机|号码|地址|联系方式|邮箱|微信|QQ)",
            # "给你/告诉你/记一下" + 信息词
            r"(给你|告诉你|记一下|记下|留个|留下).{0,10}(电话|手机|号码|地址|联系方式|邮箱|微信|QQ)",
            # 信息词 + "是" + 手机号
            r"(电话|手机|号码).{0,5}(是|为)?\s*1[3-9]\d{9}",
            # 直接给出手机号 + 动词
            r"1[3-9]\d{9}.{0,10}(记|留|存|保存|联系)",
            # "我" + 动词 + 信息
            r"我(叫|是|姓|住在?|在)",
            # 主动提供联系方式
            r"(这是|这个是).{0,5}(我的|我)",
        ]
        
        # ========== 询问信息的模式 ==========
        self.asking_patterns = [
            # "你们的/贵公司的" + 信息词
            r"(你们?|贵公司|贵司|你方|对方)的?(电话|手机|号码|地址|联系方式|联系电话|邮箱|微信|QQ)",
            # 信息词 + "是什么/是多少/在哪"
            r"(电话|手机|号码|地址|联系方式|联系电话|邮箱|微信|QQ)(是什么|是多少|在哪|怎么|如何)",
            # "怎么联系/如何联系"
            r"(怎么|如何|怎样)(联系|找到?|打电话)",
            # "有没有" + 信息词
            r"有没有.{0,5}(电话|手机|联系方式|联系电话|地址|邮箱|微信|QQ)",
            # "能不能/可以" + 给/告诉 + 信息词
            r"(能不能|可以|方便).{0,5}(给|告诉|说).{0,5}(电话|地址|联系方式|联系电话)",
            # "请问" + 信息词
            r"请问.{0,10}(电话|地址|联系方式|联系电话|邮箱|微信|QQ)",
        ]
        
        # ========== 强信号：包含具体个人信息 ==========
        self.personal_info_patterns = [
            r"1[3-9]\d{9}",  # 手机号
            r"[\w\.-]+@[\w\.-]+\.\w+",  # 邮箱
        ]
    
    def classify(self, message: str, use_llm_fallback: bool = True) -> Tuple[QueryDirection, float, str]:
        """
        分类用户消息的方向
        
        Args:
            message: 用户消息
            use_llm_fallback: 是否使用LLM兜底
        
        Returns:
            (direction, confidence, reason)
        """
        if not message or not message.strip():
            return QueryDirection.UNKNOWN, 0.0, "空消息"
        
        message = message.strip()
        
        # 阶段1：规则快速预判
        direction, confidence, reason = self._rule_based_classify(message)
        
        if direction != QueryDirection.UNKNOWN:
            return direction, confidence, reason
        
        # 阶段2：LLM意图确认（仅对unknown情况）
        if use_llm_fallback and self.deepseek:
            return self._llm_classify(message)

        return QueryDirection.UNKNOWN, 0.3, "规则无法判断，未启用LLM兜底"

    def _rule_based_classify(self, message: str) -> Tuple[QueryDirection, float, str]:
        """规则快速预判"""
        # 检查是否包含个人信息（强信号）
        has_personal_info = any(
            re.search(p, message) for p in self.personal_info_patterns
        )

        # 检查提供信息模式
        for pattern in self.providing_patterns:
            if re.search(pattern, message, re.IGNORECASE):
                confidence = 0.95 if has_personal_info else 0.85
                return QueryDirection.PROVIDING_INFO, confidence, f"匹配提供信息模式: {pattern}"

        # 检查询问信息模式
        for pattern in self.asking_patterns:
            if re.search(pattern, message, re.IGNORECASE):
                # 如果同时包含个人信息，降低置信度
                confidence = 0.7 if has_personal_info else 0.9
                return QueryDirection.ASKING_INFO, confidence, f"匹配询问信息模式: {pattern}"

        # 如果只有个人信息，没有其他模式，倾向于提供信息
        if has_personal_info:
            return QueryDirection.PROVIDING_INFO, 0.7, "包含个人信息（手机号/邮箱）"

        return QueryDirection.UNKNOWN, 0.0, "无匹配模式"

    def _llm_classify(self, message: str) -> Tuple[QueryDirection, float, str]:
        """LLM意图确认（轻量级）"""
        prompt = f"""判断用户意图，只返回一个词：
- asking: 用户在询问对方的信息（如询问电话、地址等）
- providing: 用户在提供自己的信息（如告知自己的电话、地址等）
- other: 其他情况

用户消息: {message}
意图:"""

        try:
            response = self.deepseek.chat(
                messages=[{"role": "user", "content": prompt}],
                max_tokens=10,
                temperature=0.1
            )
            result = response.get('content', '').strip().lower()

            if "asking" in result:
                return QueryDirection.ASKING_INFO, 0.8, "LLM判断: 询问信息"
            elif "providing" in result:
                return QueryDirection.PROVIDING_INFO, 0.8, "LLM判断: 提供信息"
            else:
                return QueryDirection.UNKNOWN, 0.5, f"LLM判断: {result}"
        except Exception as e:
            return QueryDirection.UNKNOWN, 0.3, f"LLM调用失败: {e}"


# 便捷函数
def classify_query_direction(
    message: str,
    deepseek_adapter=None,
    use_llm_fallback: bool = True
) -> Tuple[QueryDirection, float, str]:
    """
    便捷函数：分类查询方向

    Args:
        message: 用户消息
        deepseek_adapter: DeepSeek适配器
        use_llm_fallback: 是否使用LLM兜底

    Returns:
        (direction, confidence, reason)
    """
    classifier = QueryDirectionClassifier(deepseek_adapter)
    return classifier.classify(message, use_llm_fallback)

