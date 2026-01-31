# -*- coding: utf-8 -*-
"""
好友添加 API Blueprint
提供批量添加好友的 REST API 接口
"""

import os
import tempfile
import logging
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename

from friend_task_manager import FriendTaskManager
from ai_expert.database import AIExpertDatabase

logger = logging.getLogger(__name__)

# 创建 Blueprint
friend_bp = Blueprint('friend', __name__, url_prefix='/api/friend')

# 全局变量（由 api_server.py 注入）
_task_manager: FriendTaskManager = None
_db: AIExpertDatabase = None

# 允许的文件扩展名
ALLOWED_EXTENSIONS = {'xlsx', 'xls'}


def init_friend_api(db: AIExpertDatabase, wechat_auto, message_listener=None):
    """初始化好友 API，注入依赖"""
    global _task_manager, _db
    _db = db
    _task_manager = FriendTaskManager(db, wechat_auto, message_listener)
    logger.info("Friend API initialized")


def _allowed_file(filename: str) -> bool:
    """检查文件扩展名是否允许"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@friend_bp.route('/upload', methods=['POST'])
def upload_excel():
    """上传 Excel 文件并创建批量任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    # 检查文件
    if 'file' not in request.files:
        return jsonify({"error": "未找到上传文件"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "未选择文件"}), 400

    if not _allowed_file(file.filename):
        return jsonify({"error": "仅支持 .xlsx 或 .xls 文件"}), 400

    # 获取备注前缀（可选）
    remark_prefix = request.form.get('remark_prefix', '客户')

    try:
        # 保存到临时目录
        temp_dir = tempfile.gettempdir()
        filename = secure_filename(file.filename)
        temp_path = os.path.join(temp_dir, f"friend_add_{filename}")
        file.save(temp_path)

        # 创建批量任务
        result = _task_manager.create_batch_task(temp_path, remark_prefix)

        # 删除临时文件
        try:
            os.remove(temp_path)
        except Exception:
            pass

        if "error" in result:
            return jsonify(result), 400

        return jsonify({
            "success": True,
            **result
        })

    except Exception as e:
        logger.error(f"Upload error: {e}")
        return jsonify({"error": str(e)}), 500


@friend_bp.route('/manual', methods=['POST'])
def manual_input():
    """手动输入微信号创建批量任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    data = request.json or {}
    wechat_ids = data.get('wechat_ids', [])
    remark_prefix = data.get('remark_prefix', '客户')

    if not wechat_ids or not isinstance(wechat_ids, list):
        return jsonify({"error": "请提供微信号列表"}), 400

    # 过滤空值
    wechat_ids = [wid.strip() for wid in wechat_ids if wid and wid.strip()]
    if not wechat_ids:
        return jsonify({"error": "未找到有效的微信号"}), 400

    try:
        result = _task_manager.create_manual_task(wechat_ids, remark_prefix)

        if "error" in result:
            return jsonify(result), 400

        return jsonify({
            "success": True,
            **result
        })

    except Exception as e:
        logger.error(f"Manual input error: {e}")
        return jsonify({"error": str(e)}), 500


@friend_bp.route('/start', methods=['POST'])
def start_task():
    """开始执行批量任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    data = request.json or {}
    batch_id = data.get('batch_id')

    if not batch_id:
        return jsonify({"error": "缺少 batch_id"}), 400

    # 设置间隔时间（可选）
    interval_min = data.get('interval_min', 50)
    interval_max = data.get('interval_max', 300)
    _task_manager.set_interval(interval_min, interval_max)

    result = _task_manager.start(batch_id)

    if "error" in result:
        return jsonify(result), 400

    return jsonify({"success": True, **result})


@friend_bp.route('/pause', methods=['POST'])
def pause_task():
    """暂停任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    result = _task_manager.pause()

    if "error" in result:
        return jsonify(result), 400

    return jsonify({"success": True, **result})


@friend_bp.route('/resume', methods=['POST'])
def resume_task():
    """恢复任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    result = _task_manager.resume()

    if "error" in result:
        return jsonify(result), 400

    return jsonify({"success": True, **result})


@friend_bp.route('/cancel', methods=['POST'])
def cancel_task():
    """取消任务"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    result = _task_manager.cancel()

    if "error" in result:
        return jsonify(result), 400

    return jsonify({"success": True, **result})


@friend_bp.route('/progress', methods=['GET'])
def get_progress():
    """获取当前任务进度"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    result = _task_manager.get_progress()

    if "error" in result:
        return jsonify(result), 400

    return jsonify({"success": True, **result})


@friend_bp.route('/history', methods=['GET'])
def get_history():
    """获取历史任务记录"""
    if _task_manager is None:
        return jsonify({"error": "服务未初始化"}), 500

    try:
        with _db.get_cursor() as cursor:
            # 获取所有批次的汇总信息
            cursor.execute("""
                SELECT
                    batch_id,
                    remark_prefix,
                    MIN(created_at) as created_at,
                    COUNT(*) as total,
                    SUM(CASE WHEN result = 'success' THEN 1 ELSE 0 END) as success_count,
                    SUM(CASE WHEN result IN ('failed', 'not_found') THEN 1 ELSE 0 END) as failed_count,
                    SUM(CASE WHEN result = 'already_friend' THEN 1 ELSE 0 END) as already_friend_count,
                    SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
                FROM friend_add_tasks
                GROUP BY batch_id
                ORDER BY created_at DESC
                LIMIT 20
            """)

            batches = []
            for row in cursor.fetchall():
                batches.append({
                    "batch_id": row['batch_id'],
                    "remark_prefix": row['remark_prefix'],
                    "created_at": row['created_at'],
                    "total": row['total'],
                    "success": row['success_count'],
                    "failed": row['failed_count'],
                    "already_friend": row['already_friend_count'],
                    "cancelled": row['cancelled_count']
                })

        return jsonify({"success": True, "batches": batches})

    except Exception as e:
        logger.error(f"Get history error: {e}")
        return jsonify({"error": str(e)}), 500
