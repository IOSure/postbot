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

import { platformMetas } from '../platform';
import { fetchWithTimeout } from './fetchWithTimeout';

const Api = {
  MediaInfo: platformMetas.x.mediaInfoUrl,
};

const unescapeText = (val: string): string => {
  if (!val) return '';
  return val
    .replace(/\\\//g, '/')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
};

export const parseXMetaInfo = (payload: string | Record<string, any> | null | undefined) => {
  if (!payload) {
    return null;
  }

  if (typeof payload === 'object') {
    const user = payload?.user || payload?.data?.user || payload;
    const screenName = user?.screen_name || user?.username;
    const userId = user?.id_str || user?.rest_id || (user?.id ? String(user.id) : '');
    const name = user?.name || screenName || '';
    const avatarUrl = user?.profile_image_url_https || user?.avatarUrl || '';
    if (!screenName && !userId) {
      return null;
    }
    return {
      userId: String(userId || screenName),
      username: screenName ? String(screenName) : '',
      name: String(name || screenName || userId),
      avatarUrl: String(avatarUrl),
    };
  }

  if (typeof payload !== 'string') {
    return null;
  }

  const trimmed = payload.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('{')) {
    try {
      return parseXMetaInfo(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }

  // 从 X 首页 SSR 内嵌的 window.__INITIAL_STATE__ 提取已登录会话用户
  const initialStateIdx = trimmed.indexOf('__INITIAL_STATE__');
  const scope = initialStateIdx !== -1 ? trimmed.slice(initialStateIdx) : trimmed;

  const hasLoggedInFlag =
    /"isLoggedIn"\s*:\s*true/.test(scope) ||
    /"user_id"\s*:\s*"(\d+)"/.test(scope) ||
    /"screen_name"\s*:\s*"([A-Za-z0-9_]+)"/.test(scope);

  if (!hasLoggedInFlag || /"isLoggedIn"\s*:\s*false/.test(scope)) {
    return null;
  }

  const userIdMatch =
    scope.match(/"user_id"\s*:\s*"(\d+)"/) ||
    scope.match(/"id_str"\s*:\s*"(\d+)"/) ||
    scope.match(/"rest_id"\s*:\s*"(\d+)"/);
  const screenNameMatch = scope.match(/"screen_name"\s*:\s*"([A-Za-z0-9_]+)"/);
  const nameMatch = scope.match(/"name"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
  const avatarMatch = scope.match(/"profile_image_url_https"\s*:\s*"([^"]+)"/);

  const userId = userIdMatch?.[1] || '';
  const username = screenNameMatch?.[1] || '';
  if (!userId && !username) {
    return null;
  }

  return {
    userId: userId || username,
    username,
    name: unescapeText(nameMatch?.[1] || '') || username || userId,
    avatarUrl: unescapeText(avatarMatch?.[1] || ''),
  };
};

const getMediaInfo = async () => {
  try {
    const response = await fetchWithTimeout(Api.MediaInfo);
    if (!response || !response.ok) {
      return null;
    }
    if (response.url && /\/(i\/flow\/)?login/i.test(response.url)) {
      return null;
    }
    const body = await response.text();
    return parseXMetaInfo(body);
  } catch (error) {
    console.warn('[XMeta] 获取登录态失败:', error);
    return null;
  }
};

export const xMetaInfo = {
  getMediaInfo,
};
