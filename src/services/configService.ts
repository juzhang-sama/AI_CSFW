/**
 * 配置服务 - 首次运行配置向导相关 API
 * ========== P2 修复: 修正 API 路径与后端一致 ==========
 */

import { apiGet, apiPost, apiPut } from './api';

// 配置接口定义
export interface AppConfig {
  deepseek_api_key: string;
  monitor_keyword: string;
  daily_budget: number;
  monthly_budget: number;
  warning_threshold: number;
}

export interface FirstRunStatus {
  success: boolean;
  first_run: boolean;
}

export interface ApiKeyValidation {
  success: boolean;
  message?: string;
  error?: string;
}

/**
 * 检查是否首次运行
 * ========== P2 修复: 修正路径为 /api/ai/config/check-first-run ==========
 */
export async function checkFirstRun(): Promise<FirstRunStatus> {
  try {
    return await apiGet<FirstRunStatus>('/api/ai/config/check-first-run');
  } catch (error) {
    console.error('检查首次运行状态失败:', error);
    throw new Error('无法检查应用状态，请确保后端服务正在运行');
  }
}

/**
 * 验证 DeepSeek API Key 是否有效
 * ========== P2 修复: 修正路径为 /api/ai/config/validate-api-key ==========
 */
export async function validateApiKey(apiKey: string): Promise<ApiKeyValidation> {
  try {
    return await apiPost<ApiKeyValidation>('/api/ai/config/validate-api-key', {
      api_key: apiKey
    });
  } catch (error) {
    console.error('验证 API Key 失败:', error);
    return {
      success: false,
      error: '验证失败，请检查网络连接或 API Key 格式'
    };
  }
}

/**
 * 初始化应用配置
 * ========== P2 修复: 修正路径为 /api/ai/config/initialize ==========
 */
export async function initializeConfig(config: Partial<AppConfig>): Promise<{ success: boolean; message: string }> {
  try {
    return await apiPost<{ success: boolean; message: string }>('/api/ai/config/initialize', config);
  } catch (error) {
    console.error('初始化配置失败:', error);
    throw new Error('保存配置失败，请重试');
  }
}

/**
 * 获取当前配置
 * ========== P2 修复: 修正路径为 /api/ai/config ==========
 */
export async function getCurrentConfig(): Promise<AppConfig> {
  try {
    const response = await apiGet<{ success: boolean; config: AppConfig }>('/api/ai/config');
    return response.config;
  } catch (error) {
    console.error('获取配置失败:', error);
    throw new Error('无法获取当前配置');
  }
}

/**
 * 更新配置
 * ========== P2 修复: 修正路径为 /api/ai/config ==========
 */
export async function updateConfig(config: Partial<AppConfig>): Promise<{ success: boolean; message: string }> {
  try {
    return await apiPut<{ success: boolean; message: string }>('/api/ai/config', config);
  } catch (error) {
    console.error('更新配置失败:', error);
    throw new Error('更新配置失败，请重试');
  }
}

/**
 * 测试微信连接状态
 */
export async function testWechatConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    return await apiGet<{ connected: boolean; message: string }>('/api/status');
  } catch (error) {
    console.error('测试微信连接失败:', error);
    return {
      connected: false,
      message: '无法连接到微信，请确保微信客户端已登录且窗口可见'
    };
  }
}

/**
 * 验证监听关键词格式
 */
export function validateKeyword(keyword: string): { valid: boolean; error?: string } {
  if (!keyword || keyword.trim().length === 0) {
    return { valid: false, error: '监听关键词不能为空' };
  }
  
  if (keyword.length > 20) {
    return { valid: false, error: '监听关键词不能超过20个字符' };
  }
  
  // 检查是否包含特殊字符
  const invalidChars = /[<>:"\/\\|?*]/;
  if (invalidChars.test(keyword)) {
    return { valid: false, error: '监听关键词不能包含特殊字符 < > : " / \\ | ? *' };
  }
  
  return { valid: true };
}

/**
 * 验证 API Key 格式
 */
export function validateApiKeyFormat(apiKey: string): { valid: boolean; error?: string } {
  if (!apiKey || apiKey.trim().length === 0) {
    return { valid: false, error: 'API Key 不能为空' };
  }
  
  if (!apiKey.startsWith('sk-')) {
    return { valid: false, error: 'DeepSeek API Key 应该以 "sk-" 开头' };
  }
  
  if (apiKey.length < 20) {
    return { valid: false, error: 'API Key 长度不足，请检查是否完整' };
  }
  
  return { valid: true };
}

/**
 * 生成默认配置
 */
export function getDefaultConfig(): Partial<AppConfig> {
  return {
    monitor_keyword: '客户',
    daily_budget: 10.0,
    monthly_budget: 200.0,
    warning_threshold: 0.8
  };
}
