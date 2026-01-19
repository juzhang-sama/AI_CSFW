# -*- coding: utf-8 -*-
"""
Notification Service
通知服务 - 发送高意向客户提醒到微信文件传输助手
"""

import logging
from typing import Dict, Optional
from datetime import datetime

logger = logging.getLogger(__name__)


class NotificationService:
    """通知服务 - 通过微信文件传输助手发送提醒"""
    
    def __init__(self, wechat_bot=None):
        """
        初始化通知服务
        
        Args:
            wechat_bot: WeChatAutomation 实例（可选，延迟注入）
        """
        self.wechat_bot = wechat_bot
        self.enabled = True  # 可通过配置开关
        self.target = "文件传输助手"
    
    def set_wechat_bot(self, wechat_bot):
        """设置微信机器人实例"""
        self.wechat_bot = wechat_bot
    
    def set_enabled(self, enabled: bool):
        """启用/禁用通知"""
        self.enabled = enabled
    
    def _format_notification(self, session_id: str, analysis: Dict) -> str:
        """
        格式化通知消息
        
        Args:
            session_id: 会话ID（如 "客户-张三"）
            analysis: CustomerInfoExtractor.analyze_and_update() 的返回结果
            
        Returns:
            格式化的通知文本
        """
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        
        # 构建消息
        lines = [
            "🔥 高意向客户提醒",
            "",
            f"👤 客户：{session_id}",
            f"⏰ 时间：{timestamp}",
            ""
        ]
        
        # 联系方式
        contacts = analysis.get('contacts_found', {})
        if contacts:
            contact_lines = []
            type_emoji = {'phone': '📞', 'email': '📧', 'wechat': '💬', 'qq': '🐧'}
            type_name = {'phone': '电话', 'email': '邮箱', 'wechat': '微信', 'qq': 'QQ'}
            
            for ctype, values in contacts.items():
                emoji = type_emoji.get(ctype, '📋')
                name = type_name.get(ctype, ctype)
                for v in values:
                    contact_lines.append(f"{emoji} {name}：{v}")
            
            if contact_lines:
                lines.append("📋 留下联系方式：")
                lines.extend(contact_lines)
                lines.append("")
        
        # 购买意向
        intent_level = analysis.get('intent_level', 'none')
        intent_keywords = analysis.get('intent_keywords', [])
        
        if intent_level != 'none':
            intent_desc = {
                'high': '🔥 强烈购买意向',
                'medium': '⭐ 中等兴趣',
                'low': '💡 初步了解'
            }
            lines.append(f"💰 意向等级：{intent_desc.get(intent_level, intent_level)}")
            
            if intent_keywords:
                lines.append(f"   关键词：{', '.join(intent_keywords[:3])}")
            lines.append("")
        
        # 阶段变化
        if analysis.get('stage_updated'):
            new_stage = analysis.get('new_stage', '')
            stage_desc = {
                'cold': '❄️ 冷淡',
                'warm': '🌤️ 温暖',
                'hot': '🔥 火热',
                'customer': '✅ 已成交',
                'lost': '💔 流失'
            }
            lines.append(f"📈 阶段升级：→ {stage_desc.get(new_stage, new_stage)}")
            lines.append("")
        
        # 通知原因
        reasons = analysis.get('notification_reasons', [])
        if reasons:
            lines.append(f"📌 提醒原因：{', '.join(reasons)}")
            lines.append("")
        
        # 建议
        lines.append("💡 建议：尽快跟进此客户！")
        
        return '\n'.join(lines)
    
    def notify_high_intent_customer(self, session_id: str, analysis: Dict) -> Dict:
        """
        发送高意向客户通知
        
        Args:
            session_id: 会话ID
            analysis: 分析结果
            
        Returns:
            {'success': bool, 'message': str}
        """
        if not self.enabled:
            logger.info("[Notification] Service disabled, skipping notification")
            return {'success': False, 'message': 'Notification service disabled'}
        
        if not analysis.get('should_notify'):
            logger.debug("[Notification] No notification needed")
            return {'success': False, 'message': 'No notification needed'}
        
        # 格式化消息
        message = self._format_notification(session_id, analysis)
        
        # 发送到文件传输助手
        if self.wechat_bot:
            try:
                result = self.wechat_bot.send_message(self.target, message)
                if result.get('status') == 'success':
                    logger.info(f"[Notification] Sent to {self.target}: {session_id}")
                    return {'success': True, 'message': f'Notification sent to {self.target}'}
                else:
                    logger.error(f"[Notification] Failed: {result.get('message')}")
                    print(f"[Notification] 发送失败: {result.get('message')}")
                    return {'success': False, 'message': result.get('message')}
            except Exception as e:
                logger.error(f"[Notification] Error: {e}")
                print(f"[Notification] 发送异常: {e}")
                return {'success': False, 'message': str(e)}
        else:
            # 没有微信机器人，仅记录日志
            logger.warning("[Notification] WeChat bot not available, logging only")
            print("[Notification] 警告: 微信机器人实例不存在，无法发送通知")
            logger.info(f"[Notification Content]\n{message}")
            return {'success': False, 'message': 'WeChat bot not configured'}

