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
  MediaInfo: platformMetas.tiktok.mediaInfoUrl,
};

export const parseTikTokMetaInfo = (payload: string | Record<string, any> | null | undefined) => {
  if (!payload) {
    return null;
  }

  let parsed: any = payload;
  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (!trimmed) {
      return null;
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const uidMatch = trimmed.match(/"uid"\s*:\s*"(\d+)"/);
      const uniqueIdMatch = trimmed.match(/"uniqueId"\s*:\s*"([^"]+)"/);
      const nickNameMatch = trimmed.match(/"nickName"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
      const avatarMatch = trimmed.match(/"avatarUri"\s*:\s*\[\s*"([^"]+)"/);
      const uid = uidMatch?.[1] || '';
      const uniqueId = uniqueIdMatch?.[1] || '';
      if (!uid && !uniqueId) {
        return null;
      }
      return {
        userId: uid || uniqueId,
        username: uniqueId,
        name: nickNameMatch?.[1] || uniqueId || uid,
        avatarUrl: (avatarMatch?.[1] || '').replace(/\\\//g, '/'),
      };
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  if (parsed.message && parsed.message !== 'success') {
    return null;
  }

  const data = parsed.data || parsed;
  if (!data || typeof data !== 'object' || data.error_code) {
    return null;
  }

  const userId = data.user_id_str || (data.user_id ? String(data.user_id) : '') || data.uid || '';
  const username = data.username || data.unique_id || data.uniqueId || '';
  const name = data.screen_name || data.nickname || data.nickName || username;
  const avatarUrl = data.avatar_url || data.avatarUrl || '';

  if (!userId && !username) {
    return null;
  }

  return {
    userId: String(userId || username),
    username: String(username),
    name: String(name || username || userId),
    avatarUrl: String(avatarUrl),
  };
};

const getMediaInfo = async () => {
  try {
    const response = await fetchWithTimeout(Api.MediaInfo, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response || !response.ok) {
      return null;
    }
    const text = await response.text();
    return parseTikTokMetaInfo(text);
  } catch (error) {
    console.warn('[TikTokMeta] 获取登录态失败:', error);
    return null;
  }
};

export const tiktokMetaInfo = {
  getMediaInfo,
};
