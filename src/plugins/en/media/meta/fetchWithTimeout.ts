/**
 * Copyright (c) 2025-2099 GitCoffee All Rights Reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

export const EN_META_TIMEOUT_MS = 6000;

export const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs = EN_META_TIMEOUT_MS
): Promise<Response | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error) {
    console.warn(`[ENMeta] 请求失败或超时 (${url}):`, error);
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const decodeJsonString = (raw: string): string => {
  if (!raw || typeof raw !== 'string') {
    return '';
  }
  try {
    return JSON.parse(`"${raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  } catch {
    return raw
      .replace(/\\\//g, '/')
      .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
};
