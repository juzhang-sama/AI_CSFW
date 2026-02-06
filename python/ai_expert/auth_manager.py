# -*- coding: utf-8 -*-
"""
Authentication Manager - 本地认证模式
处理用户登录、注册及本地验证逻辑

# =============================================================================
# 商业模式说明
# =============================================================================
# 本软件采用"一次性付款 + Token 计费"模式：
# - 用户购买软件后，开发者现场交付并配置专属 API Key
# - 用户在首次运行时设置本地账号密码（用于保护本地数据）
# - 后续通过 Token 消费向用户收费
# - 无需服务器验证，所有认证逻辑在本地完成
# =============================================================================
"""
import hashlib
import platform
import json
import os
import sys
import time
from datetime import datetime, timedelta
from typing import Optional, Dict

# 导入路径工具
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from utils.paths import get_data_dir


class AuthManager:
    """本地认证管理器"""

    def __init__(self, token_file="auth_token.json", db=None):
        # 使用统一的数据目录存储 token 文件
        self.token_file = os.path.join(get_data_dir(), token_file)
        print(f"[AuthManager] Token file path: {self.token_file}")
        self.current_token = None
        self.db = db  # 数据库实例，延迟注入
        self._load_token()

    def set_database(self, db):
        """设置数据库实例（用于延迟注入，避免循环导入）"""
        self.db = db

    def get_hardware_id(self) -> str:
        """生成本机唯一的硬件指纹"""
        info = f"{platform.node()}-{platform.system()}-{platform.processor()}"
        return hashlib.md5(info.encode()).hexdigest()

    def hash_password(self, password: str) -> str:
        """对密码进行哈希"""
        return hashlib.sha256(password.encode()).hexdigest()

    def has_users(self) -> bool:
        """检查是否已有注册用户"""
        if not self.db:
            return False
        return self.db.has_local_users()

    def register(self, username: str, password: str, display_name: str = None) -> Dict:
        """注册本地用户（仅限首次运行或无用户时）"""
        if not self.db:
            return {"success": False, "message": "数据库未初始化"}

        # 密码强度校验
        if len(password) < 6:
            return {"success": False, "message": "密码长度至少6位"}

        password_hash = self.hash_password(password)
        result = self.db.create_local_user(username, password_hash, display_name)

        if result["success"]:
            return {"success": True, "message": "注册成功"}
        else:
            return {"success": False, "message": result.get("error", "注册失败")}

    def login(self, username: str, password: str) -> Dict:
        """本地登录：校验账号密码"""
        if not self.db:
            return {"success": False, "message": "数据库未初始化"}

        user = self.db.get_local_user(username)
        if not user:
            return {"success": False, "message": "账号不存在"}

        # 校验密码
        pwd_hash = self.hash_password(password)
        if pwd_hash != user["password_hash"]:
            return {"success": False, "message": "密码错误"}

        # 更新最后登录时间
        self.db.update_last_login(username)

        # 生成 Token
        hw_id = self.get_hardware_id()
        expiry = datetime.now() + timedelta(days=30)  # Token 30天有效
        token_data = {
            "username": username,
            "display_name": user.get("display_name", username),
            "hw_id": hw_id,
            "expiry": expiry.timestamp(),
            "is_admin": user.get("is_admin", True)
        }

        self.current_token = token_data
        self._save_token(token_data)

        return {
            "success": True,
            "token": f"local-token-{hw_id[:8]}",
            "username": username,
            "display_name": user.get("display_name", username),
            "message": "登录成功"
        }

    def verify_token(self) -> Dict:
        """检查当前 Token 是否有效"""
        if not self.current_token:
            return {"valid": False, "message": "未登录"}

        # 检查 Token 是否过期
        if time.time() > self.current_token.get("expiry", 0):
            return {"valid": False, "message": "登录已过期，请重新登录"}

        # 检查硬件指纹是否变更
        if self.current_token.get("hw_id") != self.get_hardware_id():
            return {"valid": False, "message": "设备环境变更，请重新登录"}

        return {
            "valid": True,
            "username": self.current_token.get("username"),
            "display_name": self.current_token.get("display_name")
        }

    def logout(self) -> Dict:
        """登出"""
        if os.path.exists(self.token_file):
            os.remove(self.token_file)
        self.current_token = None
        return {"success": True}

    def _save_token(self, data: Dict):
        """保存 Token 到本地文件"""
        try:
            with open(self.token_file, 'w') as f:
                json.dump(data, f)
        except Exception as e:
            print(f"Error saving token: {e}")

    def _load_token(self):
        """从本地文件加载 Token"""
        try:
            if os.path.exists(self.token_file):
                with open(self.token_file, 'r') as f:
                    self.current_token = json.load(f)
        except Exception as e:
            print(f"Error loading token: {e}")


# 单例实例（数据库稍后注入）
auth_manager = AuthManager()
