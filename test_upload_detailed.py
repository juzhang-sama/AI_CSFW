import sys
import os

# 添加 python 目录到路径
sys.path.insert(0, os.path.join(os.getcwd(), 'python'))

from ai_expert.knowledge_base_manager import KnowledgeBaseManager
import logging

logging.basicConfig(level=logging.DEBUG, format='[%(levelname)s] %(message)s')
logger = logging.getLogger('test_upload')

# 创建一个简单的测试文件
test_file = 'test_upload.txt'
with open(test_file, 'w', encoding='utf-8') as f:
    f.write("这是一个测试文档\n包含中文内容以测试 RAG 功能")

logger.info(f"创建测试文件: {test_file}")

try:
    kb = KnowledgeBaseManager(
        db_path='test_upload.db',
        vector_db_path='data/test_upload_vector'
    )
    
    logger.info("KnowledgeBaseManager 初始化成功")
    logger.info(f"健康状态: {kb.get_health_status()}")
    
    # 尝试上传
    logger.info("开始上传文档...")
    success = kb.add_document(test_file, bound_prompt_id=1, description="测试上传")
    
    if success:
        logger.info("✓ 上传成功!")
    else:
        logger.error("✗ 上传失败 (返回 False)")
        
except Exception as e:
    logger.error(f"✗ 上传过程中发生异常: {type(e).__name__}")
    logger.error(f"异常消息: {e}")
    import traceback
    logger.error(f"完整堆栈:\n{traceback.format_exc()}")

finally:
    # 清理
    if os.path.exists(test_file):
        os.remove(test_file)
    logger.info("测试文件已清理")
