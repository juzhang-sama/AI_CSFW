# -*- coding: utf-8 -*-
"""
DeepSeek API Adapter
DeepSeek 大模型 API 适配器
"""

import requests
import time
import json
from typing import List, Dict, Optional
from .cost_calculator import calculate_deepseek_cost

class DeepSeekAdapter:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.base_url = "https://api.deepseek.com/chat/completions"
        self.model = "deepseek-chat"
        self.timeout = 120  # 120秒超时（生成行业配置等大量内容需要较长时间）
    
    def chat(
        self, 
        prompt: str = None,
        messages: List[Dict[str, str]] = None, 
        system_prompt: str = None,
        temperature: float = 0.7,
        max_tokens: int = 1500,
        stream: bool = False,
        json_mode: bool = False
    ) -> Dict:
        """
        调用 DeepSeek Chat API
        """
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        # 构造消息列表
        if messages is None:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            if prompt:
                messages.append({"role": "user", "content": prompt})
        
        data = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": stream
        }

        # 启用 JSON Mode (DeepSeek 官方支持)
        if json_mode:
            data["response_format"] = {"type": "json_object"}
        
        max_retries = 3
        retry_delay = 1.0  # Initial delay 1s
        backoff_factor = 2.0
        
        attempt = 0
        start_time = time.time()
        
        while attempt <= max_retries:
            try:
                if attempt > 0:
                    print(f"[DeepSeek] Retrying request (Attempt {attempt}/{max_retries}) after {retry_delay}s...")
                    time.sleep(retry_delay)
                    retry_delay *= backoff_factor

                response = requests.post(
                    self.base_url,
                    headers=headers,
                    json=data,
                    timeout=self.timeout
                )
                
                response_time = time.time() - start_time
                
                # Check for retryable status codes
                if response.status_code in [429, 500, 502, 503, 504]:
                    if attempt < max_retries:
                        attempt += 1
                        continue
                    else:
                        raise Exception(f"API Error after {max_retries} retries: {response.status_code} - {response.text}")
                
                if response.status_code != 200:
                    raise Exception(f"API Error: {response.status_code} - {response.text}")
                
                result = response.json()
                
                # 极致安全的提取方式
                choices = result.get("choices", [])
                if not choices:
                    return {
                        "success": False,
                        "error": f"API 返回结果结构异常 (无 choices): {json.dumps(result, ensure_ascii=False)}"
                    }
                
                message = choices[0].get("message", {})
                content = message.get("content", "")
                
                if not content and not result.get("usage"):
                     return {
                        "success": False,
                        "error": f"API 返回空内容或异常结构: {json.dumps(result, ensure_ascii=False)}"
                    }

                usage = result.get("usage", {})
                
                prompt_tokens = usage.get("prompt_tokens", 0)
                completion_tokens = usage.get("completion_tokens", 0)
                total_tokens = usage.get("total_tokens", 0)
                
                # 计算费用
                cost = calculate_deepseek_cost(prompt_tokens, completion_tokens)
                
                return {
                    "content": content,
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "total_tokens": total_tokens,
                    "cost": cost,
                    "response_time": response_time,
                    "success": True,
                    "error": None
                }
                
            except (requests.exceptions.Timeout, requests.exceptions.ConnectionError) as e:
                if attempt < max_retries:
                    attempt += 1
                    continue
                else:
                    return {
                        "content": "",
                        "prompt_tokens": 0,
                        "completion_tokens": 0,
                        "total_tokens": 0,
                        "cost": 0.0,
                        "response_time": time.time() - start_time,
                        "success": False,
                        "error": f"请求超时/连接失败，已重试 {max_retries} 次: {str(e)}"
                    }
            
            except Exception as e:
                return {
                    "content": "",
                    "prompt_tokens": 0,
                    "completion_tokens": 0,
                    "total_tokens": 0,
                    "cost": 0.0,
                    "response_time": time.time() - start_time,
                    "success": False,
                    "error": str(e)
                }
    
    def chat_stream(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 500
    ):
        """
        流式调用 DeepSeek API
        
        Yields:
            每次返回一个字符块
        """
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        data = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True
        }
        
        try:
            response = requests.post(
                self.base_url,
                headers=headers,
                json=data,
                stream=True,
                timeout=self.timeout
            )
            
            for line in response.iter_lines():
                if line:
                    line = line.decode('utf-8')
                    if line.startswith('data: '):
                        data_str = line[6:]
                        if data_str == '[DONE]':
                            break
                        try:
                            data_json = json.loads(data_str)
                            if 'choices' in data_json and len(data_json['choices']) > 0:
                                delta = data_json['choices'][0].get('delta', {})
                                if 'content' in delta:
                                    yield delta['content']
                        except json.JSONDecodeError:
                            continue
        
        except Exception as e:
            print(f"Stream error: {e}")
            yield ""
    
    def test_connection(self) -> bool:
        """测试 API 连接"""
        try:
            result = self.chat([
                {"role": "user", "content": "你好"}
            ], max_tokens=10)
            
            return result["success"]
        
        except Exception as e:
            print(f"Connection test failed: {e}")
            return False
    def check_similarity(self, text1: str, text2: str) -> float:
        """
        使用 LLM 判断两句话的语义相似度 (0.0 - 1.0)
        """
        # 简单预处理：如果文本完全相同，直接返回 1.0
        if text1.strip() == text2.strip():
            return 1.0

        sys_prompt = "你是一个语义判断专家。请判断以下两句话的语义相似度，返回0.0到1.0之间的数值。0.0表示完全不相关，1.0表示语义完全相同。请只返回一个数字，不要包含任何其他文字。"
        user_prompt = f"句子1: {text1}\n句子2: {text2}"
        
        try:
            result = self.chat(
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.1,  # 使用低温度以获得稳定输出
                max_tokens=10
            )
            
            if result['success']:
                content = result['content'].strip()
                # 尝试提取数字
                import re
                match = re.search(r"0\.\d+|1\.0|1|0", content)
                if match:
                    return float(match.group())
            
            return 0.0
            
        except Exception as e:
            print(f"[DeepSeek] Similarity check failed: {e}")
            return 0.0

    def select_best_match(self, query: str, candidates: List[str]) -> Optional[int]:
        """
        从候选列表中选出与 query 语义最匹配的一项 (Batch Selection)
        
        Returns:
            int: 最佳匹配的索引 (0-based)，如果没有匹配则返回 None
        """
        if not candidates:
            return None
            
        # 构建带编号的候选列表
        candidates_text = "\n".join([f"{i}. {c}" for i, c in enumerate(candidates)])
        
        prompt = f"""请分析用户问题与以下候选预设问题的语义匹配度。
用户问题: "{query}"

候选预设问题列表:
{candidates_text}

请判断哪一个候选问题与用户问题语义一致或高度相关。
- 如果有匹配，请返回匹配项的编号 (0-{len(candidates)-1})。
- 如果都不匹配，请返回 -1。

只返回一个 JSON 对象，格式: {{"match_index": int, "confidence": float, "reason": "string"}}
"""
        
        try:
            result = self.chat(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.0, # 绝对理性的选择
                max_tokens=100,
                json_mode=True
            )
            
            if result['success']:
                content = result['content'].strip()
                # 尝试解析 JSON（使用正则表达式更健壮地提取）
                import re
                json_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', content)
                if json_match:
                    content = json_match.group(1).strip()

                import json
                data = json.loads(content.strip())
                idx = data.get('match_index', -1)
                
                if idx >= 0 and idx < len(candidates):
                    # 只有置信度足够高才返回 (默认 > 0.7)
                    if data.get('confidence', 0.0) >= 0.7:
                        return idx
            
            return None
            
        except Exception as e:
            print(f"[DeepSeek] Batch match failed: {e}")
            return None

    def extract_search_keywords(self, text: str) -> List[str]:
        """
        从文本中提取核心检索关键词
        """
        sys_prompt = "你是一个搜索专家。请从用户输入的文本中提取2-5个核心检索关键词，用于在历史记录中搜索相关内容。忽略无意义的虚词。结果必须是合法的 JSON 字符串列表，例如：[\"价格\", \"优惠\"]。"
        
        try:
            result = self.chat(
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": text}
                ],
                temperature=0.1,
                max_tokens=100
            )
            
            if result['success']:
                content = result['content'].strip()
                # 清理可能的 markdown 标记
                content = content.replace("```json", "").replace("```", "").strip()
                try:
                    keywords = json.loads(content)
                    if isinstance(keywords, list):
                        return keywords
                except:
                    pass
            
            # 如果解析失败，回退到简单的分词（这里简单按空格分）
            return [w for w in text.split() if len(w) > 1][:5]
            
        except Exception as e:
            print(f"[DeepSeek] Keyword extraction failed: {e}")
            return []
