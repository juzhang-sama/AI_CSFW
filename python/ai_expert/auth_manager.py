# -*- coding: utf-8 -*-
"""
Authentication Manager
处理用户登录、硬件绑定及模拟云端验证逻辑
"""
import uuid
import hashlib
import platform
import json
import os
import time
from datetime import datetime, timedelta

# 模拟的云端用户数据库 (仅用于演示，后期替换为真实 API 调用)
MOCK_USERS = {
    "13800000000": {
        "password_hash": hashlib.sha256("123456".encode()).hexdigest(),
        "expiry_date": (datetime.now() + timedelta(days=365)).strftime("%Y-%m-%d"),
        "machine_id": None  # 首次登录自动绑定
    }
}

class AuthManager:
    def __init__(self, token_file="auth_token.json"):
        self.token_file = os.path.join(os.path.dirname(os.path.dirname(__file__)), token_file)
        self.current_token = None
        self._load_token()

    def get_hardware_id(self):
        """生成本机唯一的硬件指纹"""
        # 简单组合：节点名 + 系统 + 处理器
        # 商业版建议使用更底层的 CPU/主板序列号 (如 `wmic cpu get processorid`)
        info = f"{platform.node()}-{platform.system()}-{platform.processor()}"
        return hashlib.md5(info.encode()).hexdigest()

    def login(self, phone, password):
        """模拟登录：校验账号密码及硬件绑定"""
        user = MOCK_USERS.get(phone)
        if not user:
            return {"success": False, "message": "账号不存在"}

        # 校验密码
        pwd_hash = hashlib.sha256(password.encode()).hexdigest()
        if pwd_hash != user["password_hash"]:
            return {"success": False, "message": "密码错误"}

        # 校验硬件绑定
        hw_id = self.get_hardware_id()
        if user["machine_id"] and user["machine_id"] != hw_id:
            return {"success": False, "message": "账号已在其他设备绑定，请联系管理员解绑"}
        
        # 首次登录自动绑定
        if not user["machine_id"]:
            user["machine_id"] = hw_id

        # 生成 Token (模拟 JWT)
        expiry = datetime.now() + timedelta(days=7) # Token 7天有效
        token_data = {
            "phone": phone,
            "hw_id": hw_id,
            "expiry": expiry.timestamp(),
            "license_expiry": user["expiry_date"]
        }
        
        self.current_token = token_data
        self._save_token(token_data)
        
        return {
            "success": True, 
            "token": "mock-jwt-token-" + hw_id,
            "expiry_date": user["expiry_date"],
            "message": "登录成功"
        }

    def verify_token(self):
        """检查当前 Token 是否有效"""
        if not self.current_token:
            return {"valid": False, "message": "未登录"}
        
        # 检查 Token 是否过期
        if time.time() > self.current_token.get("expiry", 0):
            return {"valid": False, "message": "登录已过期，请重新登录"}
            
        # 检查硬件指纹是否变更 (防止拷贝 Token 文件到其他电脑)
        if self.current_token.get("hw_id") != self.get_hardware_id():
            return {"valid": False, "message": "设备环境变更，请重新登录"}

        return {"valid": True, "user": self.current_token["phone"]}

    def logout(self):
        if os.path.exists(self.token_file):
            os.remove(self.token_file)
        self.current_token = None
        return {"success": True}

    def _save_token(self, data):
        try:
            with open(self.token_file, 'w') as f:
                json.dump(data, f)
        except Exception as e:
            print(f"Error saving token: {e}")

    def _load_token(self):
        try:
            if os.path.exists(self.token_file):
                with open(self.token_file, 'r') as f:
                    self.current_token = json.load(f)
        except Exception as e:
            print(f"Error loading token: {e}")

# 单例实例
auth_manager = AuthManager()
