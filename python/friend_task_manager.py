"""
好友添加任务管理器
负责批量添加好友的任务调度、状态管理、消息优先级处理
"""

import threading
import random
import time
import uuid
import logging
from datetime import datetime
from typing import Optional, Dict, List
import pandas as pd

# 配置日志级别，确保 INFO 级别的日志能够输出
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)


class FriendTaskManager:
    """好友添加任务管理器"""

    # 任务状态常量
    STATUS_PENDING = 'pending'
    STATUS_PROCESSING = 'processing'
    STATUS_COMPLETED = 'completed'
    STATUS_PAUSED = 'paused'
    STATUS_CANCELLED = 'cancelled'

    # 结果常量
    RESULT_SUCCESS = 'success'
    RESULT_FAILED = 'failed'
    RESULT_ALREADY_FRIEND = 'already_friend'
    RESULT_NOT_FOUND = 'not_found'

    def __init__(self, db, wechat_auto, message_listener=None):
        """
        初始化任务管理器
        Args:
            db: AIExpertDatabase 实例
            wechat_auto: WeChatAutomation 实例
            message_listener: WeChatMessageListener 实例（用于检查消息队列）
        """
        self.db = db
        self.wechat = wechat_auto
        self.message_listener = message_listener
        
        # 任务控制
        self.current_batch_id: Optional[str] = None
        self.is_running = False
        self.is_paused = False
        self._stop_event = threading.Event()
        self._task_thread: Optional[threading.Thread] = None

        # 间隔时间配置（用户可自定义）
        self.interval_min = 50
        self.interval_max = 300
        self._last_intervals: List[int] = []  # 记录最近的间隔，避免重复

        # 倒计时状态（用于前端显示）
        self._countdown_seconds = 0  # 当前倒计时剩余秒数
        self._countdown_lock = threading.Lock()

    def create_batch_task(self, excel_path: str, remark_prefix: str = '客户') -> Dict:
        """
        从 Excel 创建批量任务
        Args:
            excel_path: Excel 文件路径
            remark_prefix: 备注前缀
        Returns:
            {"batch_id": "xxx", "total": N, "message": "..."}
        """
        try:
            # 读取 Excel，第一行作为表头（会被自动跳过）
            df = pd.read_excel(excel_path, header=0)
            if df.empty:
                return {"error": "Excel 文件为空"}

            # 获取第一列（微信号），表头已被跳过，这里是纯数据
            wechat_ids = df.iloc[:, 0].dropna().astype(str).tolist()

            # 过滤掉可能的表头残留（如"微信号"、"wechat"等）
            filtered_ids = []
            for wid in wechat_ids:
                wid = wid.strip()
                # 跳过空值和常见表头名称
                if wid and wid.lower() not in ['微信号', 'wechat', 'wechatid', 'wxid', 'id', '账号']:
                    filtered_ids.append(wid)

            if not filtered_ids:
                return {"error": "未找到有效的微信号"}

            # 生成批次ID
            batch_id = str(uuid.uuid4())[:8]

            # 写入数据库
            count = 0
            with self.db.get_cursor() as cursor:
                for wechat_id in filtered_ids:
                    wechat_id = wechat_id.strip()
                    if wechat_id:
                        cursor.execute("""
                            INSERT INTO friend_add_tasks
                            (batch_id, wechat_id, remark_prefix, status)
                            VALUES (?, ?, ?, ?)
                        """, (batch_id, wechat_id, remark_prefix, self.STATUS_PENDING))
                        count += 1

            logger.info(f"Created batch task: {batch_id}, total: {count}")

            # 设置当前批次ID，以便 get_progress 可以查询
            self.current_batch_id = batch_id

            return {
                "batch_id": batch_id,
                "total": count,
                "message": f"成功导入 {count} 个微信号"
            }
        except Exception as e:
            logger.error(f"Error creating batch task: {e}")
            return {"error": str(e)}

    def create_manual_task(self, wechat_ids: List[str], remark_prefix: str = '客户') -> Dict:
        """
        从手动输入创建批量任务
        Args:
            wechat_ids: 微信号列表
            remark_prefix: 备注前缀
        Returns:
            {"batch_id": "xxx", "total": N, "message": "..."}
        """
        try:
            if not wechat_ids:
                return {"error": "微信号列表为空"}

            # 生成批次ID
            batch_id = str(uuid.uuid4())[:8]

            # 写入数据库
            count = 0
            with self.db.get_cursor() as cursor:
                for wechat_id in wechat_ids:
                    wechat_id = wechat_id.strip()
                    if wechat_id:
                        cursor.execute("""
                            INSERT INTO friend_add_tasks
                            (batch_id, wechat_id, remark_prefix, status)
                            VALUES (?, ?, ?, ?)
                        """, (batch_id, wechat_id, remark_prefix, self.STATUS_PENDING))
                        count += 1

            if count == 0:
                return {"error": "未找到有效的微信号"}

            # 设置当前批次ID，以便 get_progress 可以查询
            self.current_batch_id = batch_id

            logger.info(f"Created manual task: {batch_id}, total: {count}")
            return {
                "batch_id": batch_id,
                "total": count,
                "message": f"成功添加 {count} 个微信号"
            }
        except Exception as e:
            logger.error(f"Error creating manual task: {e}")
            return {"error": str(e)}

    def set_interval(self, min_seconds: int, max_seconds: int):
        """设置间隔时间范围"""
        self.interval_min = max(10, min_seconds)  # 最小10秒
        self.interval_max = max(self.interval_min + 10, max_seconds)
        logger.info(f"Interval set to {self.interval_min}-{self.interval_max} seconds")

    def start(self, batch_id: str) -> Dict:
        """开始执行批量任务"""
        if self.is_running:
            return {"error": "已有任务正在执行"}
        
        self.current_batch_id = batch_id
        self.is_running = True
        self.is_paused = False
        self._stop_event.clear()
        self._last_intervals = []
        
        # 启动任务线程
        self._task_thread = threading.Thread(target=self._run_batch_task, daemon=True)
        self._task_thread.start()
        
        return {"message": "任务已开始", "batch_id": batch_id}

    def pause(self) -> Dict:
        """暂停任务"""
        if not self.is_running:
            return {"error": "没有正在执行的任务"}
        self.is_paused = True
        logger.info(f"Task paused: {self.current_batch_id}")
        return {"message": "任务已暂停"}

    def resume(self) -> Dict:
        """恢复任务"""
        if not self.is_running:
            return {"error": "没有正在执行的任务"}
        if not self.is_paused:
            return {"error": "任务未处于暂停状态"}
        self.is_paused = False
        logger.info(f"Task resumed: {self.current_batch_id}")
        return {"message": "任务已恢复"}

    def cancel(self) -> Dict:
        """取消任务"""
        if not self.is_running:
            return {"error": "没有正在执行的任务"}

        batch_id = self.current_batch_id
        self._stop_event.set()
        self.is_running = False

        # 将剩余 pending 任务标记为 cancelled
        with self.db.get_cursor() as cursor:
            cursor.execute("""
                UPDATE friend_add_tasks
                SET status = ?
                WHERE batch_id = ? AND status = ?
            """, (self.STATUS_CANCELLED, batch_id, self.STATUS_PENDING))

        # 发送汇总通知
        self._send_summary_notification()

        # 删除该批次的所有任务记录
        with self.db.get_cursor() as cursor:
            cursor.execute("""
                DELETE FROM friend_add_tasks WHERE batch_id = ?
            """, (batch_id,))

        # 清空当前批次ID
        self.current_batch_id = None

        logger.info(f"Task cancelled and deleted: {batch_id}")
        return {"message": "任务已取消"}

    def get_progress(self) -> Dict:
        """获取当前进度"""
        if not self.current_batch_id:
            return {"error": "没有活动任务"}

        with self.db.get_cursor() as cursor:
            # 统计各状态数量
            cursor.execute("""
                SELECT status, COUNT(*) as count
                FROM friend_add_tasks
                WHERE batch_id = ?
                GROUP BY status
            """, (self.current_batch_id,))

            stats = {row['status']: row['count'] for row in cursor.fetchall()}

            # 统计结果
            cursor.execute("""
                SELECT result, COUNT(*) as count
                FROM friend_add_tasks
                WHERE batch_id = ? AND status = ?
                GROUP BY result
            """, (self.current_batch_id, self.STATUS_COMPLETED))

            results = {row['result']: row['count'] for row in cursor.fetchall()}

            # 获取当前正在处理的任务
            cursor.execute("""
                SELECT wechat_id FROM friend_add_tasks
                WHERE batch_id = ? AND status = ?
                LIMIT 1
            """, (self.current_batch_id, self.STATUS_PROCESSING))
            processing_row = cursor.fetchone()
            current_wechat_id = processing_row['wechat_id'] if processing_row else None

        total = sum(stats.values())
        completed = stats.get(self.STATUS_COMPLETED, 0)
        processing = stats.get(self.STATUS_PROCESSING, 0)
        pending = stats.get(self.STATUS_PENDING, 0)

        # 获取当前倒计时剩余秒数
        with self._countdown_lock:
            countdown = self._countdown_seconds

        # 计算预计剩余时间：当前倒计时 + 剩余任务数 * 平均间隔
        remaining_tasks = pending  # 不包括当前正在处理的
        avg_interval = (self.interval_min + self.interval_max) / 2
        estimated_seconds = countdown + int(remaining_tasks * avg_interval)

        return {
            "batch_id": self.current_batch_id,
            "total": total,
            "completed": completed,
            "processing": processing,
            "pending": pending,
            "current_index": completed + 1,  # 当前正在处理第几个
            "current_wechat_id": current_wechat_id,
            "success": results.get(self.RESULT_SUCCESS, 0),
            "failed": results.get(self.RESULT_FAILED, 0) + results.get(self.RESULT_NOT_FOUND, 0),
            "already_friend": results.get(self.RESULT_ALREADY_FRIEND, 0),
            "cancelled": stats.get(self.STATUS_CANCELLED, 0),
            "is_running": self.is_running,
            "is_paused": self.is_paused,
            "progress_percent": round(completed / total * 100, 1) if total > 0 else 0,
            "estimated_seconds": estimated_seconds,
            "countdown_seconds": countdown  # 当前等待倒计时
        }

    def _run_batch_task(self):
        """批量任务执行主循环"""
        print(f"[FriendTask] ========== Starting batch task: {self.current_batch_id} ==========")
        logger.info(f"Starting batch task: {self.current_batch_id}")
        processed_count = 0

        try:
            while not self._stop_event.is_set():
                # 检查暂停状态
                if self.is_paused:
                    time.sleep(1)
                    continue

                # 检查是否有待处理消息（消息优先）
                if self._check_message_queue():
                    print("[FriendTask] Message queue has pending items, waiting...")
                    logger.info("Message queue has pending items, waiting...")
                    time.sleep(2)
                    continue

                # 获取下一个待处理任务
                task = self._get_next_pending_task()
                print(f"[FriendTask] Got next task: {task}")
                if not task:
                    print("[FriendTask] All tasks completed")
                    logger.info("All tasks completed")
                    break

                # 执行添加好友
                task_id, wechat_id, remark_prefix = task['id'], task['wechat_id'], task['remark_prefix']
                print(f"[FriendTask] Processing task {task_id}: {wechat_id}")
                logger.info(f"Processing task {task_id}: {wechat_id}")
                self._update_task_status(task_id, self.STATUS_PROCESSING)

                try:
                    print(f"[FriendTask] Calling add_friend for {wechat_id}...")
                    result = self.wechat.add_friend(wechat_id, remark_prefix)
                    print(f"[FriendTask] add_friend returned: {result}")
                    logger.info(f"add_friend result for {wechat_id}: {result}")
                    # 处理结果
                    self._process_result(task_id, wechat_id, result)
                    print(f"[FriendTask] _process_result completed for task {task_id}")
                except Exception as e:
                    print(f"[FriendTask] ERROR adding friend {wechat_id}: {e}")
                    logger.error(f"Error adding friend {wechat_id}: {e}")
                    import traceback
                    traceback.print_exc()
                    self._update_task_status(task_id, self.STATUS_COMPLETED, self.RESULT_FAILED, str(e))
                    self._send_notification(f"【添加失败】微信号: {wechat_id}，原因: {str(e)}")

                processed_count += 1
                print(f"[FriendTask] Processed {processed_count} tasks so far")
                logger.info(f"Processed {processed_count} tasks so far")

                # 检查是否还有待处理任务，如果没有则不需要等待
                next_task = self._get_next_pending_task()
                print(f"[FriendTask] Next pending task: {next_task}")
                if not next_task:
                    print("[FriendTask] No more pending tasks, finishing...")
                    logger.info("No more pending tasks, finishing...")
                    break

                # 生成随机间隔并等待
                if not self._stop_event.is_set():
                    interval = self._generate_random_interval(processed_count)
                    print(f"[FriendTask] Waiting {interval} seconds before next task...")
                    logger.info(f"Waiting {interval} seconds before next task...")

                    # 设置倒计时并分段等待
                    with self._countdown_lock:
                        self._countdown_seconds = interval

                    for i in range(interval):
                        if self._stop_event.is_set():
                            logger.info("Stop event detected, breaking wait loop")
                            break
                        if self.is_paused:
                            logger.info("Paused during wait, breaking wait loop")
                            break
                        time.sleep(1)
                        # 更新倒计时
                        with self._countdown_lock:
                            self._countdown_seconds = interval - i - 1

                    # 重置倒计时
                    with self._countdown_lock:
                        self._countdown_seconds = 0

            # 发送汇总通知
            self._send_summary_notification()

        except Exception as e:
            logger.error(f"Error in batch task: {e}")
            import traceback
            logger.error(traceback.format_exc())
        finally:
            self.is_running = False
            logger.info(f"Batch task finished: {self.current_batch_id}")

    def _get_next_pending_task(self) -> Optional[Dict]:
        """获取下一个待处理任务"""
        with self.db.get_cursor() as cursor:
            cursor.execute("""
                SELECT id, wechat_id, remark_prefix
                FROM friend_add_tasks
                WHERE batch_id = ? AND status = ?
                ORDER BY id ASC LIMIT 1
            """, (self.current_batch_id, self.STATUS_PENDING))
            row = cursor.fetchone()
            if row:
                return {"id": row['id'], "wechat_id": row['wechat_id'], "remark_prefix": row['remark_prefix']}
        return None

    def _update_task_status(self, task_id: int, status: str, result: str = None, error_msg: str = None):
        """更新任务状态"""
        with self.db.get_cursor() as cursor:
            if status == self.STATUS_COMPLETED:
                cursor.execute("""
                    UPDATE friend_add_tasks
                    SET status = ?, result = ?, error_message = ?, completed_at = ?
                    WHERE id = ?
                """, (status, result, error_msg, datetime.now().isoformat(), task_id))
            else:
                cursor.execute("""
                    UPDATE friend_add_tasks SET status = ? WHERE id = ?
                """, (status, task_id))

    def _process_result(self, task_id: int, wechat_id: str, result: Dict):
        """处理添加结果并发送通知"""
        status = result.get('status', 'error')
        message = result.get('message', '')
        logger.info(f"Processing result for {wechat_id}: status={status}, message={message}")

        if status == 'success':
            self._update_task_status(task_id, self.STATUS_COMPLETED, self.RESULT_SUCCESS)
            self._send_notification(f"【添加成功】微信号: {wechat_id}")
            logger.info(f"Task {task_id} marked as COMPLETED with result SUCCESS")
        elif status == 'already_friend':
            self._update_task_status(task_id, self.STATUS_COMPLETED, self.RESULT_ALREADY_FRIEND)
            self._send_notification(f"【添加失败】微信号: {wechat_id}，原因: 已经是好友")
            logger.info(f"Task {task_id} marked as COMPLETED with result ALREADY_FRIEND")
        else:
            # 解析失败原因
            error_reason = "未知原因"
            if "not found" in message.lower() or "不存在" in message:
                error_reason = "用户不存在"
                self._update_task_status(task_id, self.STATUS_COMPLETED, self.RESULT_NOT_FOUND, error_reason)
            else:
                self._update_task_status(task_id, self.STATUS_COMPLETED, self.RESULT_FAILED, message)
                error_reason = message if message else "操作失败"
            self._send_notification(f"【添加失败】微信号: {wechat_id}，原因: {error_reason}")

    def _generate_random_interval(self, processed_count: int) -> int:
        """生成随机间隔时间，确保连续3个以上时不重复"""
        max_attempts = 10
        for _ in range(max_attempts):
            interval = random.randint(self.interval_min, self.interval_max)
            # 如果已处理>=3个，确保间隔不与最近2次相同
            if processed_count >= 3 and interval in self._last_intervals[-2:]:
                continue
            break

        # 记录间隔
        self._last_intervals.append(interval)
        if len(self._last_intervals) > 5:
            self._last_intervals.pop(0)

        return interval

    def _check_message_queue(self) -> bool:
        """
        检查消息监听器队列是否有待处理消息
        注意：为避免无限阻塞，增加最大等待次数限制
        """
        # 如果没有消息监听器，直接返回 False（不阻塞）
        if not self.message_listener:
            return False

        # 检查是否有 msg_queue 属性
        if not hasattr(self.message_listener, 'msg_queue'):
            return False

        # 检查队列是否为空
        try:
            queue_empty = self.message_listener.msg_queue.empty()
            if not queue_empty:
                # 记录等待次数，避免无限等待
                if not hasattr(self, '_msg_wait_count'):
                    self._msg_wait_count = 0
                self._msg_wait_count += 1

                # 如果等待超过 30 次（约 60 秒），强制继续执行
                if self._msg_wait_count > 30:
                    logger.warning(f"Message queue wait timeout ({self._msg_wait_count} times), forcing continue...")
                    self._msg_wait_count = 0
                    return False

                return True
            else:
                # 队列为空，重置等待计数
                self._msg_wait_count = 0
                return False
        except Exception as e:
            logger.error(f"Error checking message queue: {e}")
            return False

    def _send_notification(self, message: str):
        """发送通知到文件传输助手"""
        try:
            self.wechat.send_message("文件传输助手", message)
            logger.info(f"Notification sent: {message}")
        except Exception as e:
            logger.error(f"Failed to send notification: {e}")

    def _send_summary_notification(self):
        """发送汇总通知"""
        progress = self.get_progress()
        summary = (
            f"【批量添加完成】\n"
            f"总计: {progress['total']} 个\n"
            f"成功: {progress['success']} 个\n"
            f"失败: {progress['failed']} 个\n"
            f"已是好友: {progress['already_friend']} 个\n"
            f"已取消: {progress['cancelled']} 个"
        )
        self._send_notification(summary)

