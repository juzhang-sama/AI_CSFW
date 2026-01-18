# -*- coding: utf-8 -*-
"""
动态阈值调节器

根据查询类型和历史数据动态调整 RAG 检索阈值，提高检索精度。

功能:
1. 根据查询类型返回最优阈值
2. 基于历史检索数据自动学习最优阈值
3. 支持 A/B 测试不同阈值策略

使用方式:
    from ai_expert.dynamic_threshold import DynamicThresholdAdjuster
    
    adjuster = DynamicThresholdAdjuster()
    threshold = adjuster.get_threshold(query="价格多少", query_type="price")
"""

import os
import json
from typing import Dict, Optional, Tuple
from datetime import datetime, timedelta


class QueryType:
    """查询类型枚举"""
    PRICE = "price"           # 价格咨询
    PRODUCT = "product"       # 产品介绍
    SUPPORT = "support"       # 售后支持
    GENERAL = "general"       # 通用问答
    GREETING = "greeting"     # 问候寒暄
    COMPLAINT = "complaint"   # 投诉抱怨


class DynamicThresholdAdjuster:
    """动态阈值调节器"""
    
    # 默认阈值配置
    DEFAULT_THRESHOLDS = {
        QueryType.PRICE: 0.50,      # 价格需要精确匹配
        QueryType.PRODUCT: 0.35,    # 产品介绍允许模糊
        QueryType.SUPPORT: 0.40,    # 售后中等精度
        QueryType.GENERAL: 0.35,    # 通用默认值
        QueryType.GREETING: 0.60,   # 问候需要精确
        QueryType.COMPLAINT: 0.45,  # 投诉需要准确
    }
    
    # 预设问答阈值配置
    PRESET_QA_THRESHOLDS = {
        QueryType.PRICE: 0.80,
        QueryType.PRODUCT: 0.70,
        QueryType.SUPPORT: 0.75,
        QueryType.GENERAL: 0.75,
        QueryType.GREETING: 0.85,
        QueryType.COMPLAINT: 0.75,
    }
    
    # 查询类型关键词映射
    QUERY_TYPE_KEYWORDS = {
        QueryType.PRICE: ['价格', '多少钱', '费用', '收费', '报价', '优惠', '打折', '便宜'],
        QueryType.PRODUCT: ['产品', '功能', '特点', '介绍', '什么是', '有什么', '怎么用'],
        QueryType.SUPPORT: ['售后', '退款', '换货', '维修', '保修', '投诉', '问题', '故障'],
        QueryType.GREETING: ['你好', '在吗', '您好', '早上好', '下午好', '晚上好'],
        QueryType.COMPLAINT: ['投诉', '不满', '差评', '垃圾', '骗子', '举报'],
    }
    
    def __init__(self, config_path: str = None):
        """
        初始化调节器
        
        Args:
            config_path: 自定义配置文件路径
        """
        self.config_path = config_path
        self.custom_thresholds = {}
        self.learning_data = {}
        
        if config_path and os.path.exists(config_path):
            self._load_config()
    
    def _load_config(self):
        """加载自定义配置"""
        try:
            with open(self.config_path, 'r', encoding='utf-8') as f:
                config = json.load(f)
                self.custom_thresholds = config.get('thresholds', {})
                self.learning_data = config.get('learning_data', {})
        except Exception as e:
            print(f"[DynamicThreshold] Failed to load config: {e}")
    
    def _save_config(self):
        """保存配置"""
        if not self.config_path:
            return
        
        try:
            config = {
                'thresholds': self.custom_thresholds,
                'learning_data': self.learning_data,
                'updated_at': datetime.now().isoformat()
            }
            with open(self.config_path, 'w', encoding='utf-8') as f:
                json.dump(config, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"[DynamicThreshold] Failed to save config: {e}")
    
    def classify_query_type(self, query: str) -> str:
        """
        根据查询内容自动分类查询类型
        
        Args:
            query: 用户查询
        
        Returns:
            查询类型
        """
        query_lower = query.lower()
        
        for query_type, keywords in self.QUERY_TYPE_KEYWORDS.items():
            for keyword in keywords:
                if keyword in query_lower:
                    return query_type
        
        return QueryType.GENERAL
    
    def get_threshold(
        self, 
        query: str = None, 
        query_type: str = None,
        for_preset_qa: bool = False
    ) -> float:
        """
        获取检索阈值
        
        Args:
            query: 用户查询 (用于自动分类)
            query_type: 查询类型 (如果已知)
            for_preset_qa: 是否用于预设问答匹配
        
        Returns:
            推荐的阈值
        """
        # 确定查询类型
        if query_type is None and query:
            query_type = self.classify_query_type(query)
        
        if query_type is None:
            query_type = QueryType.GENERAL
        
        # 选择阈值表
        if for_preset_qa:
            threshold_table = self.PRESET_QA_THRESHOLDS
        else:
            threshold_table = self.DEFAULT_THRESHOLDS
        
        # 优先使用自定义阈值
        if query_type in self.custom_thresholds:
            return self.custom_thresholds[query_type]
        
        # 使用默认阈值
        return threshold_table.get(query_type, 0.35)
    
    def get_threshold_with_context(
        self,
        query: str,
        session_history: list = None,
        for_preset_qa: bool = False
    ) -> Tuple[float, str, str]:
        """
        获取带上下文的阈值 (返回更多信息)
        
        Args:
            query: 用户查询
            session_history: 会话历史
            for_preset_qa: 是否用于预设问答
        
        Returns:
            (threshold, query_type, reason)
        """
        query_type = self.classify_query_type(query)
        threshold = self.get_threshold(query_type=query_type, for_preset_qa=for_preset_qa)
        
        reason = f"Query classified as '{query_type}', using threshold {threshold}"

        return threshold, query_type, reason

    def record_retrieval_result(
        self,
        query_type: str,
        threshold_used: float,
        was_successful: bool,
        retrieval_score: float = None
    ):
        """
        记录检索结果，用于学习最优阈值

        Args:
            query_type: 查询类型
            threshold_used: 使用的阈值
            was_successful: 检索是否成功（用户是否采用）
            retrieval_score: 实际检索分数
        """
        if query_type not in self.learning_data:
            self.learning_data[query_type] = {
                'total': 0,
                'successful': 0,
                'scores': [],
                'thresholds_tried': {}
            }

        data = self.learning_data[query_type]
        data['total'] += 1

        if was_successful:
            data['successful'] += 1

        if retrieval_score is not None:
            data['scores'].append(retrieval_score)
            # 只保留最近 100 个分数
            if len(data['scores']) > 100:
                data['scores'] = data['scores'][-100:]

        # 记录阈值效果
        threshold_key = f"{threshold_used:.2f}"
        if threshold_key not in data['thresholds_tried']:
            data['thresholds_tried'][threshold_key] = {'total': 0, 'successful': 0}

        data['thresholds_tried'][threshold_key]['total'] += 1
        if was_successful:
            data['thresholds_tried'][threshold_key]['successful'] += 1

        self._save_config()

    def get_optimal_threshold(self, query_type: str) -> Optional[float]:
        """
        基于历史数据计算最优阈值

        Returns:
            最优阈值，如果数据不足返回 None
        """
        if query_type not in self.learning_data:
            return None

        data = self.learning_data[query_type]

        # 需要至少 20 个样本才能计算
        if data['total'] < 20:
            return None

        # 找出成功率最高的阈值
        best_threshold = None
        best_success_rate = 0.0

        for threshold_str, stats in data['thresholds_tried'].items():
            if stats['total'] >= 5:  # 至少 5 次尝试
                success_rate = stats['successful'] / stats['total']
                if success_rate > best_success_rate:
                    best_success_rate = success_rate
                    best_threshold = float(threshold_str)

        return best_threshold

    def get_stats(self) -> Dict:
        """获取学习统计信息"""
        stats = {}

        for query_type, data in self.learning_data.items():
            total = data['total']
            successful = data['successful']

            stats[query_type] = {
                'total_queries': total,
                'successful_queries': successful,
                'success_rate': (successful / total * 100) if total > 0 else 0,
                'avg_score': sum(data['scores']) / len(data['scores']) if data['scores'] else 0,
                'optimal_threshold': self.get_optimal_threshold(query_type),
                'current_threshold': self.get_threshold(query_type=query_type)
            }

        return stats


# 全局单例
_global_adjuster: Optional[DynamicThresholdAdjuster] = None

def get_threshold_adjuster(config_path: str = None) -> DynamicThresholdAdjuster:
    """获取全局阈值调节器实例"""
    global _global_adjuster
    if _global_adjuster is None:
        if config_path is None:
            config_path = os.path.join(
                os.path.dirname(os.path.dirname(__file__)),
                'data',
                'threshold_config.json'
            )
        _global_adjuster = DynamicThresholdAdjuster(config_path)
    return _global_adjuster

