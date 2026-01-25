# -*- coding: utf-8 -*-
"""
路径工具模块 - 统一处理开发模式和生产模式的路径差异

核心问题：
- 开发模式: __file__ 指向源码目录
- 生产模式: __file__ 指向 PyInstaller 的 _internal 目录

使用方法：
    from utils.paths import get_config_path, get_data_dir
    
    config_path = get_config_path()  # 自动适配环境
"""

import sys
import os


def is_frozen() -> bool:
    """判断是否是 PyInstaller 打包后的环境"""
    return getattr(sys, 'frozen', False)


def get_executable_dir() -> str:
    """获取可执行文件所在目录（生产模式）或项目根目录（开发模式）"""
    if is_frozen():
        # 生产模式: sys.executable = resources/python/dt-ai-backend.exe
        return os.path.dirname(sys.executable)
    else:
        # 开发模式: 返回 python/ 目录
        return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get_resources_dir() -> str:
    """获取 resources 目录（生产模式）或项目根目录（开发模式）"""
    if is_frozen():
        # 生产模式: resources/python/ -> resources/
        return os.path.dirname(get_executable_dir())
    else:
        # 开发模式: python/ -> 项目根目录
        return os.path.dirname(get_executable_dir())


def get_config_dir() -> str:
    """获取配置文件目录"""
    return os.path.join(get_resources_dir(), 'config')


def get_config_path(filename: str = 'ai_config.json') -> str:
    """获取配置文件完整路径"""
    return os.path.join(get_config_dir(), filename)


def get_data_dir() -> str:
    """获取数据目录（存放数据库、向量库等）"""
    if is_frozen():
        # 生产模式: 使用 resources/data/ 或用户数据目录
        data_dir = os.path.join(get_resources_dir(), 'data')
    else:
        # 开发模式: 项目根目录/data/
        data_dir = os.path.join(get_resources_dir(), 'data')
    
    # 确保目录存在
    os.makedirs(data_dir, exist_ok=True)
    return data_dir


def get_database_path(filename: str = 'ai_expert.db') -> str:
    """获取数据库文件路径"""
    return os.path.join(get_data_dir(), filename)


def get_vector_store_path() -> str:
    """获取向量存储目录"""
    return os.path.join(get_data_dir(), 'vector_store')


def log_paths():
    """打印路径信息（用于调试）"""
    print(f"[Paths] frozen: {is_frozen()}")
    print(f"[Paths] sys.executable: {sys.executable}")
    print(f"[Paths] executable_dir: {get_executable_dir()}")
    print(f"[Paths] resources_dir: {get_resources_dir()}")
    print(f"[Paths] config_dir: {get_config_dir()}")
    print(f"[Paths] config_path: {get_config_path()}")
    print(f"[Paths] data_dir: {get_data_dir()}")
    print(f"[Paths] config exists: {os.path.exists(get_config_path())}")


# 模块加载时输出路径信息（便于调试）
if __name__ == '__main__':
    log_paths()

