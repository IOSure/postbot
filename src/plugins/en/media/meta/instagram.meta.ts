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
  MediaInfo: platformMetas.instagram.mediaInfoUrl,
};

const unescapeIgString = (val: string): string => {
  if (!val) return '';
  return val
    .replace(/\\\//g, '/')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
};

export const parseInstagramMetaInfo = (payload: string | Record<string, any> | null | undefined) => {
  if (!payload) {
    return null;
  }

  if (typeof payload === 'object') {
    const viewer = payload?.viewer || payload?.data?.user || payload?.user || payload;
    if (!viewer || typeof viewer !== 'object') {
      return null;
    }
    const username = viewer?.username || '';
    const userId = viewer?.id || viewer?.pk || viewer?.viewerId || '';
    const fullName = viewer?.full_name || viewer?.name || '';
    const avatarUrl = viewer?.profile_pic_url || viewer?.profile_pic_url_hd || '';
    if (!username && !userId) {
      return null;
    }
    return {
      userId: String(userId || username),
      username: String(username),
      name: String(fullName || username || userId),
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
      return parseInstagramMetaInfo(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }

  // Instagram 首页未登录时常包含 "viewer":null
  if (/"viewer"\s*:\s*null/.test(trimmed) && !/"viewerId"\s*:\s*"\d+"/.test(trimmed)) {
    return null;
  }

  const viewerBlockMatch = trimmed.match(/"viewer"\s*:\s*\{([\s\S]{1,1500}?)\}/);
  const scope = viewerBlockMatch ? viewerBlockMatch[1] : trimmed;

  const viewerIdMatch =
    trimmed.match(/"viewerId"\s*:\s*"(\d+)"/) ||
    scope.match(/"id"\s*:\s*"(\d+)"/) ||
    scope.match(/"pk"\s*:\s*"(\d+)"/);
  const usernameMatch = scope.match(/"username"\s*:\s*"([A-Za-z0-9._]+)"/);
  const fullNameMatch = scope.match(/"full_name"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
  const avatarMatch = scope.match(/"profile_pic_url(?:_hd)?"\s*:\s*"([^"]+)"/);

  const userId = viewerIdMatch?.[1] || '';
  const username = usernameMatch?.[1] || '';
  if (!userId || userId === '0') {
    return null;
  }

  return {
    userId,
    username,
    name: unescapeIgString(fullNameMatch?.[1] || '') || username || `Instagram (${userId})`,
    avatarUrl: unescapeIgString(avatarMatch?.[1] || ''),
  };
};

const getMediaInfo = async () => {
  try {
    const response = await fetchWithTimeout(Api.MediaInfo);
    if (!response || !response.ok) {
      return null;
    }
    if (response.url && /\/accounts\/login/i.test(response.url)) {
      return null;
    }
    const body = await response.text();
    return parseInstagramMetaInfo(body);
  } catch (error) {
    console.warn('[InstagramMeta] 获取登录态失败:', error);
    return null;
  }
};

export const instagramMetaInfo = {
  getMediaInfo,
};
