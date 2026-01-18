# -*- coding: utf-8 -*-
"""
Health Monitor - 系统健康监控模块
提供统一的健康检查、性能监控和告警功能
"""

import os
import time
import threading
import psutil
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List
from dataclasses import dataclass, field
from collections import deque

from .logger import api_logger as logger


@dataclass
class HealthStatus:
    """健康状态数据类"""
    status: str  # healthy, degraded, unhealthy
    message: str
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())
    details: Dict[str, Any] = field(default_factory=dict)


@dataclass
class PerformanceMetrics:
    """性能指标数据类"""
    cpu_percent: float
    memory_percent: float
    memory_mb: float
    disk_percent: float
    active_threads: int
    uptime_seconds: float


class HealthMonitor:
    """系统健康监控器"""
    
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        """单例模式"""
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance
    
    def __init__(self):
        if self._initialized:
            return
        
        self._initialized = True
        self._start_time = time.time()
        
        # 性能指标历史 (最近 100 条)
        self._metrics_history: deque = deque(maxlen=100)
        
        # API 调用统计
        self._api_stats = {
            'total_requests': 0,
            'success_count': 0,
            'error_count': 0,
            'total_response_time': 0.0,
            'errors_by_type': {}
        }
        self._api_stats_lock = threading.Lock()
        
        # 组件状态
        self._component_status: Dict[str, HealthStatus] = {}
        
        logger.info("HealthMonitor initialized")
    
    def get_system_metrics(self) -> PerformanceMetrics:
        """获取系统性能指标"""
        process = psutil.Process()
        
        return PerformanceMetrics(
            cpu_percent=psutil.cpu_percent(interval=0.1),
            memory_percent=process.memory_percent(),
            memory_mb=process.memory_info().rss / 1024 / 1024,
            disk_percent=psutil.disk_usage('/').percent if os.name != 'nt' else psutil.disk_usage('C:').percent,
            active_threads=threading.active_count(),
            uptime_seconds=time.time() - self._start_time
        )
    
    def record_api_call(self, success: bool, response_time: float, error_type: str = None):
        """记录 API 调用"""
        with self._api_stats_lock:
            self._api_stats['total_requests'] += 1
            self._api_stats['total_response_time'] += response_time
            
            if success:
                self._api_stats['success_count'] += 1
            else:
                self._api_stats['error_count'] += 1
                if error_type:
                    self._api_stats['errors_by_type'][error_type] = \
                        self._api_stats['errors_by_type'].get(error_type, 0) + 1
    
    def get_api_stats(self) -> Dict[str, Any]:
        """获取 API 统计"""
        with self._api_stats_lock:
            total = self._api_stats['total_requests']
            return {
                'total_requests': total,
                'success_count': self._api_stats['success_count'],
                'error_count': self._api_stats['error_count'],
                'success_rate': round(self._api_stats['success_count'] / total * 100, 2) if total > 0 else 100,
                'avg_response_time': round(self._api_stats['total_response_time'] / total, 3) if total > 0 else 0,
                'errors_by_type': dict(self._api_stats['errors_by_type'])
            }
    
    def set_component_status(self, component: str, status: str, message: str, details: Dict = None):
        """设置组件状态"""
        self._component_status[component] = HealthStatus(
            status=status,
            message=message,
            details=details or {}
        )
    
    def check_database(self, db) -> HealthStatus:
        """检查数据库健康状态"""
        try:
            conn = db.get_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            conn.close()
            return HealthStatus(status="healthy", message="Database connection OK")
        except Exception as e:
            logger.error(f"Database health check failed: {e}")
            return HealthStatus(status="unhealthy", message=f"Database error: {str(e)}")
    
    def check_api_key(self) -> HealthStatus:
        """检查 API Key 配置"""
        from .config import Config
        api_key = Config.get_deepseek_api_key()

        if not api_key:
            return HealthStatus(status="unhealthy", message="DeepSeek API Key not configured")
        if len(api_key) < 20:
            return HealthStatus(status="degraded", message="API Key seems invalid (too short)")
        return HealthStatus(status="healthy", message="API Key configured")

    def get_full_health_check(self, db=None) -> Dict[str, Any]:
        """执行完整的健康检查"""
        metrics = self.get_system_metrics()

        # 基础健康状态
        health = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "uptime_seconds": metrics.uptime_seconds,
            "uptime_human": self._format_uptime(metrics.uptime_seconds),
            "checks": {},
            "metrics": {
                "cpu_percent": metrics.cpu_percent,
                "memory_percent": round(metrics.memory_percent, 2),
                "memory_mb": round(metrics.memory_mb, 2),
                "disk_percent": metrics.disk_percent,
                "active_threads": metrics.active_threads
            },
            "api_stats": self.get_api_stats()
        }

        # API Key 检查
        api_key_status = self.check_api_key()
        health["checks"]["api_key"] = {
            "status": api_key_status.status,
            "message": api_key_status.message
        }

        # 数据库检查
        if db:
            db_status = self.check_database(db)
            health["checks"]["database"] = {
                "status": db_status.status,
                "message": db_status.message
            }

        # 组件状态
        health["checks"]["components"] = {
            name: {"status": s.status, "message": s.message}
            for name, s in self._component_status.items()
        }

        # 计算总体状态
        all_statuses = [api_key_status.status]
        if db:
            all_statuses.append(db_status.status)
        all_statuses.extend([s.status for s in self._component_status.values()])

        if "unhealthy" in all_statuses:
            health["status"] = "unhealthy"
        elif "degraded" in all_statuses:
            health["status"] = "degraded"

        return health

    def _format_uptime(self, seconds: float) -> str:
        """格式化运行时间"""
        days = int(seconds // 86400)
        hours = int((seconds % 86400) // 3600)
        minutes = int((seconds % 3600) // 60)

        if days > 0:
            return f"{days}d {hours}h {minutes}m"
        elif hours > 0:
            return f"{hours}h {minutes}m"
        else:
            return f"{minutes}m"


# 全局监控器实例
_monitor: Optional[HealthMonitor] = None


def get_health_monitor() -> HealthMonitor:
    """获取全局健康监控器实例"""
    global _monitor
    if _monitor is None:
        _monitor = HealthMonitor()
    return _monitor

