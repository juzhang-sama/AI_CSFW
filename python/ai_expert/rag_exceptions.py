# -*- coding: utf-8 -*-
"""
RAG 知识库异常处理模块
提供细粒度的异常分类和用户友好的错误消息
"""

class DocumentProcessingError(Exception):
    """文档处理异常基类"""
    
    def __init__(self, message: str, error_code: str, details: str = None):
        """
        Args:
            message: 用户友好的错误消息
            error_code: 错误代码（用于日志和监控）
            details: 技术细节（可选，用于调试）
        """
        self.message = message
        self.error_code = error_code
        self.details = details
        super().__init__(self.message)
    
    def to_dict(self):
        """转换为字典格式（用于 API 响应）"""
        result = {
            'error': self.message,
            'error_code': self.error_code
        }
        if self.details:
            result['details'] = self.details
        return result


class ModelNotLoadedError(DocumentProcessingError):
    """Embedding 模型未加载"""
    
    def __init__(self, details: str = None):
        super().__init__(
            message="RAG 功能未启用，无法处理文档",
            error_code="MODEL_NOT_LOADED",
            details=details or "Embedding 模型加载失败，请检查模型文件或网络连接"
        )


class FileNotFoundError(DocumentProcessingError):
    """文件不存在"""
    
    def __init__(self, file_path: str):
        super().__init__(
            message="文件不存在",
            error_code="FILE_NOT_FOUND",
            details=f"路径: {file_path}"
        )


class PDFEncryptedError(DocumentProcessingError):
    """PDF 文件已加密"""
    
    def __init__(self):
        super().__init__(
            message="PDF 文件已加密，请先解密后上传",
            error_code="PDF_ENCRYPTED",
            details="请使用 PDF 编辑工具移除密码保护"
        )


class PDFNoTextError(DocumentProcessingError):
    """PDF 无法提取文本"""
    
    def __init__(self):
        super().__init__(
            message="PDF 文件无法提取文本（可能是扫描版或图片 PDF）",
            error_code="PDF_NO_TEXT",
            details="建议使用 OCR 工具转换后再上传，或直接上传图片格式"
        )


class PDFCorruptedError(DocumentProcessingError):
    """PDF 文件损坏"""
    
    def __init__(self, original_error: str):
        super().__init__(
            message="PDF 文件损坏或格式不正确",
            error_code="PDF_CORRUPTED",
            details=original_error
        )


class DOCXEmptyError(DocumentProcessingError):
    """Word 文档为空"""
    
    def __init__(self):
        super().__init__(
            message="Word 文档为空或无法提取内容",
            error_code="DOCX_EMPTY",
            details="请检查文档是否包含文本内容"
        )


class DOCXCorruptedError(DocumentProcessingError):
    """Word 文档损坏"""
    
    def __init__(self, original_error: str):
        super().__init__(
            message="Word 文档格式错误或文件损坏",
            error_code="DOCX_CORRUPTED",
            details=original_error
        )


class OCRNoTextError(DocumentProcessingError):
    """OCR 未识别到文字"""
    
    def __init__(self):
        super().__init__(
            message="图片中未识别到文字",
            error_code="OCR_NO_TEXT",
            details="请确保图片清晰且包含文字内容"
        )


class OCRFailedError(DocumentProcessingError):
    """OCR 识别失败"""
    
    def __init__(self, original_error: str):
        super().__init__(
            message="图片 OCR 识别失败",
            error_code="OCR_FAILED",
            details=original_error
        )


class TextEncodingError(DocumentProcessingError):
    """文本文件编码错误"""
    
    def __init__(self):
        super().__init__(
            message="文本文件编码不支持，请使用 UTF-8 编码",
            error_code="TEXT_ENCODING_ERROR",
            details="建议使用记事本或 VS Code 将文件另存为 UTF-8 格式"
        )


class EmptyContentError(DocumentProcessingError):
    """文档内容为空"""
    
    def __init__(self):
        super().__init__(
            message="文档内容为空，无法索引",
            error_code="EMPTY_CONTENT",
            details="请确保文档包含有效的文本内容"
        )


class EmbeddingFailedError(DocumentProcessingError):
    """向量计算失败"""
    
    def __init__(self, original_error: str):
        super().__init__(
            message="向量计算失败，请稍后重试",
            error_code="EMBEDDING_FAILED",
            details=original_error
        )


class UnknownProcessingError(DocumentProcessingError):
    """未知处理错误"""
    
    def __init__(self, original_error: str):
        super().__init__(
            message="文档处理失败",
            error_code="UNKNOWN_ERROR",
            details=original_error
        )

