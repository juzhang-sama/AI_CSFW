/**
 * API 服务配置
 * 统一管理 API 地址和认证
 */

// API 基础地址
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// API Key (从环境变量获取)
const API_KEY = import.meta.env.VITE_API_KEY || '';

/**
 * 获取认证头
 */
export function getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };
    
    if (API_KEY) {
        headers['X-API-Key'] = API_KEY;
    }
    
    return headers;
}

/**
 * 封装的 fetch 函数，自动添加认证头
 */
export async function apiFetch(
    endpoint: string,
    options: RequestInit & { timeout?: number } = {}
): Promise<Response> {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const { timeout = 30000, ...fetchOptions } = options; // 默认 30s 超时

    const headers = {
        ...getAuthHeaders(),
        ...options.headers,
    };

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            ...fetchOptions,
            headers,
            signal: controller.signal,
        });
        clearTimeout(id);
        return response;
    } catch (error) {
        clearTimeout(id);
        throw error;
    }
}

/**
 * 文件上传专用函数（不设置 Content-Type，让浏览器自动设置 multipart/form-data）
 */
export async function apiUploadFile(
    endpoint: string,
    formData: FormData
): Promise<Response> {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

    // 只添加认证头，不设置 Content-Type
    const headers: Record<string, string> = {};
    if (API_KEY) {
        headers['X-API-Key'] = API_KEY;
    }

    return fetch(url, {
        method: 'POST',
        headers,
        body: formData,
    });
}

/**
 * GET 请求
 */
export async function apiGet<T>(endpoint: string): Promise<T> {
    const response = await apiFetch(endpoint);
    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

/**
 * POST 请求
 */
export async function apiPost<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

/**
 * PUT 请求
 */
export async function apiPut<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await apiFetch(endpoint, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

/**
 * DELETE 请求
 */
export async function apiDelete<T>(endpoint: string): Promise<T> {
    const response = await apiFetch(endpoint, {
        method: 'DELETE',
    });
    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

// API 端点常量
export const API_ENDPOINTS = {
    // 状态
    STATUS: '/api/status',

    // 消息
    SEND_MESSAGE: '/api/send',
    MESSAGE_STREAM: '/api/messages/stream',

    // AI 专家
    AI_PROMPTS: '/api/ai/prompts',
    AI_GENERATE: '/api/ai/generate',
    AI_RECORD_SELECTION: '/api/ai/record-selection',
    AI_RECORD_MODIFICATION: '/api/ai/record-modification',
    AI_HISTORY: '/api/ai/history',
    AI_FAVORITES: '/api/ai/favorites',

    // 看板
    KANBAN_TASKS: '/api/ai/kanban/tasks',

    // 分析
    ANALYTICS_OVERVIEW: '/api/ai/analytics/overview',
    ANALYTICS_TRENDS: '/api/ai/analytics/trends',

    // 配置
    CONFIG: '/api/ai/config',

    // 上下文
    CONTEXT_SESSION: '/api/ai/context/session',
} as const;

/**
 * 业务 API 封装 - 统一认证和错误处理
 */

// AI 生成回复
export async function generateAIReply(data: {
    session_id: string;
    customer_message: string;
    conversation_history?: Array<{ role: string; content: string }>;
    prompt_id?: number;
    single_version?: boolean;
    reply_style?: string;
}) {
    return apiPost(API_ENDPOINTS.AI_GENERATE, data);
}

// 发送消息
export async function sendMessage(data: {
    who: string;
    message: string;
}) {
    return apiPost(API_ENDPOINTS.SEND_MESSAGE, data);
}

// 获取 AI 专家列表
export async function getAIExperts() {
    return apiGet(API_ENDPOINTS.AI_PROMPTS);
}

// 获取历史记录
export async function getAIHistory(sessionId: string, limit: number = 10) {
    return apiGet(`${API_ENDPOINTS.AI_HISTORY}/${encodeURIComponent(sessionId)}?limit=${limit}`);
}

// 获取收藏列表
export async function getFavorites() {
    return apiGet(API_ENDPOINTS.AI_FAVORITES);
}

// 删除会话
export async function deleteSession(sessionId: string) {
    return apiDelete(`${API_ENDPOINTS.CONTEXT_SESSION}/${encodeURIComponent(sessionId)}`);
}

// 获取配置
export async function getConfig() {
    return apiGet(API_ENDPOINTS.CONFIG);
}

