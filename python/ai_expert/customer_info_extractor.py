# -*- coding: utf-8 -*-
"""
Customer Info Extractor
客户信息智能提取器 - 自动提取联系方式、识别购买意向、更新客户记忆
"""

import re
from typing import Dict, List, Optional, Tuple
from datetime import datetime
from .customer_memory import CustomerMemory, CustomerStage
from .intent_recognizer import IntentRecognizer, CustomerIntent


class CustomerInfoExtractor:
    """客户信息智能提取器"""
    
    def __init__(self, customer_memory: CustomerMemory, intent_recognizer: IntentRecognizer = None):
        self.customer_memory = customer_memory
        self.intent_recognizer = intent_recognizer
        
        # 联系方式提取正则（与 pii_masker 类似，但用于提取而非脱敏）
        self.patterns = {
            'phone': r'(?:\+86)?1[3-9]\d{9}',
            'email': r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}',
            'wechat': r'(?:微信|wx|WeChat)[号:]?\s*([a-zA-Z0-9_-]{5,20})',
            'qq': r'(?:QQ|qq)[号:]?\s*(\d{5,12})',
        }
        
        # 购买意向关键词（按强度分级）
        self.intent_keywords = {
            'high': [  # 高意向 - 明确购买信号 + 线下体验意向
                # 购买相关
                '怎么买', '购买', '下单', '付款', '支付', '要了', '就这个', '决定了',
                '想买', '我要买', '我买', '买它',
                '什么时候发货', '多久能到', '怎么付', '能开发票', '签合同',
                '定金', '全款', '分期', '优惠价', '最低多少', '买一个', '要一个',
                # 线下体验意向 - 问地址/营业时间
                '地址', '在哪', '在哪里', '怎么走', '怎么去', '位置', '门店',
                '店铺地址', '店在哪', '实体店', '线下店', '专卖店',
                '营业时间', '几点开门', '几点关门', '几点营业', '几点下班',
                '什么时候开门', '什么时候关门', '周末营业', '节假日营业',
                '可以去店里', '想去店里', '过去看看', '上门看', '到店',
                '预约', '预约时间', '预约到店', '什么时候方便'
            ],
            'medium': [  # 中意向 - 有兴趣但未决定
                '详细介绍', '具体说说', '有什么优势', '效果怎么样',
                '案例', '成功率', '保障', '售后', '试用', '体验',
                '考虑一下', '回去商量', '对比一下', '再想想'
            ],
            'low': [  # 低意向 - 初步了解
                '了解一下', '看看', '问问', '咨询', '什么价格', '多少钱'
            ]
        }
        
        # 提供信息的关键词模式
        self.providing_info_patterns = [
            r'我的(?:电话|手机|号码|微信|QQ|邮箱)',
            r'(?:电话|手机|号码|微信|QQ|邮箱)是',
            r'联系我.*(?:电话|手机)',
            r'给你(?:留|发).*(?:电话|号码)',
        ]
    
    def extract_contact_info(self, message: str) -> Dict[str, List[str]]:
        """
        提取联系方式
        
        Args:
            message: 用户消息
            
        Returns:
            {
                'phone': ['15236894378'],
                'email': ['test@example.com'],
                'wechat': ['wx_id_123'],
                'qq': ['123456789']
            }
        """
        contacts = {}
        
        # 提取手机号
        phones = re.findall(self.patterns['phone'], message)
        if phones:
            contacts['phone'] = list(set(phones))
        
        # 提取邮箱
        emails = re.findall(self.patterns['email'], message)
        if emails:
            contacts['email'] = list(set(emails))
        
        # 提取微信号
        wechat_matches = re.findall(self.patterns['wechat'], message, re.IGNORECASE)
        if wechat_matches:
            contacts['wechat'] = list(set(wechat_matches))
        
        # 提取QQ号
        qq_matches = re.findall(self.patterns['qq'], message, re.IGNORECASE)
        if qq_matches:
            contacts['qq'] = list(set(qq_matches))
        
        return contacts
    
    def detect_purchase_intent_level(self, message: str) -> Tuple[str, float, List[str]]:
        """
        检测购买意向等级
        
        Args:
            message: 用户消息
            
        Returns:
            (intent_level, confidence, matched_keywords)
            intent_level: 'high' | 'medium' | 'low' | 'none'
        """
        message_lower = message.lower()
        
        # 按优先级检查
        for level in ['high', 'medium', 'low']:
            matched = []
            for keyword in self.intent_keywords[level]:
                if keyword in message_lower:
                    matched.append(keyword)
            
            if matched:
                # 计算置信度：匹配越多越高
                confidence = min(len(matched) / 3, 1.0)
                
                # 如果是 high，直接返回
                if level == 'high':
                    return level, confidence, matched
                
                # 如果是 medium/low，暂存结果，后续看 LLM 能否提升
                # 这里简单起见，如果关键词匹配到了，暂时就返回关键词结果
                # 如果需要 LLM 升级 medium -> high，可以在这里扩展逻辑
                return level, confidence, matched
        
        # 关键词未匹配或仅匹配低意向，尝试使用 LLM 二次确认 (如果有 intent_recognizer)
        if self.intent_recognizer:
            try:
                # 调用 IntentRecognizer (内部已集成 LLM 兜底)
                intent_res = self.intent_recognizer.recognize_intent(message)
                
                # 映射 IntentRecognizer 结果到购买意向等级
                from .intent_recognizer import CustomerIntent
                
                intent = intent_res.get('intent')
                # CLOSING -> high
                if intent == CustomerIntent.CLOSING:
                    return 'high', intent_res.get('confidence', 0.8), ['LLM_CLOSING_INTENT']
                # INTEREST -> medium (如果之前没匹配到或只匹配到 low)
                elif intent == CustomerIntent.INTEREST:
                    return 'medium', intent_res.get('confidence', 0.6), ['LLM_INTEREST_INTENT']
                
            except Exception as e:
                print(f"[CustomerInfoExtractor] LLM check failed: {e}")

        return 'none', 0.0, []
    
    def is_providing_contact(self, message: str) -> bool:
        """判断用户是否在主动提供联系方式"""
        for pattern in self.providing_info_patterns:
            if re.search(pattern, message):
                return True
        return False

    def _mask_contact(self, contact_type: str, value: str) -> str:
        """脱敏联系方式（用于存储和显示）"""
        if contact_type == 'phone' and len(value) >= 11:
            return value[:3] + "****" + value[7:]
        elif contact_type == 'email' and '@' in value:
            parts = value.split('@')
            name = parts[0]
            if len(name) > 2:
                return name[:1] + "***" + name[-1:] + "@" + parts[1]
            return "***@" + parts[1]
        return value[:2] + "***" if len(value) > 4 else "***"

    def _determine_new_stage(self, current_stage: str, intent_level: str, has_contact: bool) -> str:
        """根据意向和联系方式判断新的客户阶段"""
        stage_priority = {
            CustomerStage.COLD: 1,
            CustomerStage.WARM: 2,
            CustomerStage.HOT: 3,
            CustomerStage.CUSTOMER: 4,
            CustomerStage.LOST: 0
        }

        # 确定目标阶段
        if intent_level == 'high' or has_contact:
            target_stage = CustomerStage.HOT
        elif intent_level == 'medium':
            target_stage = CustomerStage.WARM
        else:
            target_stage = current_stage  # 保持不变

        # 只升级不降级（除非是 LOST）
        current_priority = stage_priority.get(current_stage, 1)
        target_priority = stage_priority.get(target_stage, 1)

        if target_priority > current_priority:
            return target_stage
        return current_stage

    def analyze_and_update(self, session_id: str, message: str, customer_name: str = None) -> Dict:
        """
        分析消息并自动更新客户记忆

        Args:
            session_id: 会话ID
            message: 用户消息

        Returns:
            {
                'contacts_found': {'phone': ['152****4378']},
                'intent_level': 'high',
                'intent_keywords': ['怎么买', '下单'],
                'stage_updated': True,
                'new_stage': 'hot',
                'should_notify': True,
                'notification_reasons': ['留下联系方式', '高购买意向'],
                'auto_notes': '2026-01-13 14:48 客户留下电话(152****4378)，表示想购买'
            }
        """
        result = {
            'contacts_found': {},
            'intent_level': 'none',
            'intent_confidence': 0.0,  # 新增：意向置信度
            'intent_keywords': [],
            'stage_updated': False,
            'new_stage': None,
            'should_notify': False,
            'notification_reasons': [],
            'auto_notes': None
        }

        # 1. 提取联系方式
        contacts = self.extract_contact_info(message)
        is_providing = self.is_providing_contact(message)

        # 放宽条件：只要检测到联系方式就记录（不再强制要求匹配"提供信息"模式）
        # 原因：用户可能直接发送手机号，不一定会说"我的电话是..."
        if contacts:
            # 脱敏后存储
            masked_contacts = {}
            for contact_type, values in contacts.items():
                masked_contacts[contact_type] = [self._mask_contact(contact_type, v) for v in values]
            result['contacts_found'] = masked_contacts

            # 如果用户明确表示在提供联系方式，增加日志
            if is_providing:
                print(f"[CustomerAnalysis] 用户主动提供联系方式: {masked_contacts}")

        # 2. 检测购买意向
        intent_level, confidence, matched_keywords = self.detect_purchase_intent_level(message)
        result['intent_level'] = intent_level
        result['intent_confidence'] = confidence  # 保存置信度
        result['intent_keywords'] = matched_keywords

        # 3. 获取当前客户记忆
        memory = self.customer_memory.get_memory(session_id)
        current_stage = memory.get('stage', CustomerStage.COLD)

        # 4. 判断是否需要更新阶段
        has_contact = bool(result['contacts_found'])
        new_stage = self._determine_new_stage(current_stage, intent_level, has_contact)

        if new_stage != current_stage:
            result['stage_updated'] = True
            result['new_stage'] = new_stage

        # 5. 判断是否需要通知
        notification_reasons = []
        if has_contact:
            notification_reasons.append('留下联系方式')
        if intent_level == 'high':
            notification_reasons.append('高购买意向')
        elif intent_level == 'medium' and has_contact:
            notification_reasons.append('中等意向+留联系方式')

        if notification_reasons:
            result['should_notify'] = True
            result['notification_reasons'] = notification_reasons

        # 6. 生成自动备注
        notes_parts = []
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M')

        if has_contact:
            contact_desc = []
            for ctype, values in result['contacts_found'].items():
                type_name = {'phone': '电话', 'email': '邮箱', 'wechat': '微信', 'qq': 'QQ'}.get(ctype, ctype)
                contact_desc.append(f"{type_name}({values[0]})")
            notes_parts.append(f"客户留下{','.join(contact_desc)}")

        if intent_level == 'high':
            notes_parts.append(f"表示想购买(关键词:{','.join(matched_keywords[:2])})")
        elif intent_level == 'medium':
            notes_parts.append(f"有一定兴趣(关键词:{','.join(matched_keywords[:2])})")

        if notes_parts:
            result['auto_notes'] = f"{timestamp} {'; '.join(notes_parts)}"

        # 7. 更新客户记忆
        if result['stage_updated'] or has_contact or result['auto_notes']:
            updates = {}

            if result['stage_updated']:
                updates['stage'] = new_stage

            if customer_name:
                updates['customer_name'] = customer_name

            if has_contact:
                # 添加到 provided_info
                provided_info = memory.get('provided_info', [])
                for ctype, values in result['contacts_found'].items():
                    for v in values:
                        info_entry = {
                            'type': ctype,
                            'value': v,
                            'timestamp': datetime.now().isoformat()
                        }
                        # 避免重复
                        if not any(p.get('value') == v for p in provided_info if isinstance(p, dict)):
                            provided_info.append(info_entry)
                updates['provided_info'] = provided_info

            if result['auto_notes']:
                # 追加到 notes
                existing_notes = memory.get('notes', '') or ''
                if existing_notes:
                    updates['notes'] = existing_notes + '\n' + result['auto_notes']
                else:
                    updates['notes'] = result['auto_notes']

            # 更新意图
            if intent_level != 'none':
                updates['last_intent'] = intent_level

            # 执行更新
            if updates:
                self.customer_memory.update_memory(session_id, updates)

        return result

