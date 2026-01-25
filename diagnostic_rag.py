
import os
import sys
import logging

# 设置日志显示
logging.basicConfig(level=logging.INFO, format='[%(levelname)s] %(message)s')
logger = logging.getLogger('diagnostic')

def diagnostic():
    logger.info("Starting KnowledgeBaseManager diagnostic...")
    
    # 1. 检查环境变量
    logger.info(f"Python Version: {sys.version}")
    logger.info(f"Current Directory: {os.getcwd()}")
    
    # 将 python 目录加入路径以便导入
    sys.path.append(os.path.join(os.getcwd(), 'python'))
    
    # 2. 检查依赖库导入
    dependencies = [
        'numpy',
        'sentence_transformers',
        'langchain',
        'pypdf',
        'docx',
        'easyocr',
        'sqlite3'
    ]
    
    missing_deps = []
    for dep in dependencies:
        try:
            __import__(dep)
            logger.info(f"✓ {dep} imported successfully")
        except ImportError as e:
            logger.warning(f"✗ {dep} failed to import: {e}")
            missing_deps.append(dep)
            
    # 3. 尝试实例化 KnowledgeBaseManager
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        logger.info("Importing KnowledgeBaseManager...")
        
        # 使用测试数据库路径
        kb = KnowledgeBaseManager(
            db_path='test_diag.db', 
            vector_db_path='data/test_vector_store'
        )
        logger.info("✓ KnowledgeBaseManager initialized")
        
        status = kb.get_health_status()
        logger.info(f"Health Status: {status}")
        
        if not status['model_loaded']:
            logger.warning(f"Embedding model NOT loaded. Error: {status.get('last_error')}")
            
        # 4. 测试文件处理 (TXT)
        test_file = 'test_diag.txt'
        with open(test_file, 'w', encoding='utf-8') as f:
            f.write("This is a diagnostic test content for RAG.")
            
        logger.info(f"Testing add_document with {test_file}...")
        try:
            success = kb.add_document(test_file, bound_prompt_id=0, description="Diagnostic test")
            logger.info(f"✓ add_document (TXT) result: {success}")
        except Exception as e:
            logger.error(f"✗ add_document (TXT) failed: {e}")
            import traceback
            logger.error(traceback.format_exc())
            
        # 5. 清理测试数据
        if os.path.exists(test_file): os.remove(test_file)
        
    except Exception as e:
        logger.error(f"✗ Diagnostic failed overall: {e}")
        import traceback
        logger.error(traceback.format_exc())

if __name__ == "__main__":
    diagnostic()
