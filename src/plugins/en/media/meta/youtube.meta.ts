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
  MediaInfo: platformMetas.youtube.mediaInfoUrl,
};

const unescapeYtString = (val: string): string => {
  if (!val) return '';
  return val
    .replace(/\\\//g, '/')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
};

export const parseYouTubeMetaInfo = (html: string | null | undefined) => {
  if (!html || typeof html !== 'string') {
    return null;
  }

  // YouTube 页面明确携带 LOGGED_IN 布尔标志
  if (/"LOGGED_IN"\s*:\s*false/.test(html)) {
    return null;
  }
  const isLoggedIn = /"LOGGED_IN"\s*:\s*true/.test(html);
  if (!isLoggedIn) {
    return null;
  }

  const channelIdMatch =
    html.match(/"externalChannelId"\s*:\s*"(UC[A-Za-z0-9_-]+)"/) ||
    html.match(/"DELEGATED_SESSION_ID"\s*:\s*"([^"]+)"/) ||
    html.match(/"DATASYNC_ID"\s*:\s*"([^"|]+)/);

  const handleMatch =
    html.match(/"channelHandle"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/) ||
    html.match(/"canonicalBaseUrl"\s*:\s*"\/(@[^"]+)"/);

  const nameMatch =
    html.match(/"accountName"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/) ||
    html.match(/"channelName"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);

  const avatarMatch =
    html.match(/"accountPhoto"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/) ||
    html.match(/"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/);

  const userId = unescapeYtString(channelIdMatch?.[1] || '');
  const username = unescapeYtString(handleMatch?.[1] || '');
  const name = unescapeYtString(nameMatch?.[1] || '') || username || 'YouTube 账号';
  const avatarUrl = unescapeYtString(avatarMatch?.[1] || '');

  return {
    userId: userId || username || 'youtube_logged_in',
    username,
    name,
    avatarUrl,
  };
};

const getMediaInfo = async () => {
  try {
    const response = await fetchWithTimeout(Api.MediaInfo);
    if (!response || !response.ok) {
      return null;
    }
    const body = await response.text();
    return parseYouTubeMetaInfo(body);
  } catch (error) {
    console.warn('[YouTubeMeta] 获取登录态失败:', error);
    return null;
  }
};

export const youtubeMetaInfo = {
  getMediaInfo,
};
