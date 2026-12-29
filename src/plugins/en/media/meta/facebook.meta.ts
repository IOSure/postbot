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
  MediaInfo: platformMetas.facebook.mediaInfoUrl,
};

const unescapeFbString = (val: string): string => {
  if (!val) return '';
  return val
    .replace(/\\\//g, '/')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
};

export const parseFacebookMetaInfo = (html: string | null | undefined) => {
  if (!html || typeof html !== 'string') {
    return null;
  }

  const userIdMatch =
    html.match(/"USER_ID"\s*:\s*"(\d+)"/) ||
    html.match(/"ACCOUNT_ID"\s*:\s*"(\d+)"/) ||
    html.match(/"actorID"\s*:\s*"(\d+)"/);

  const userId = userIdMatch?.[1] || '';
  // Facebook 未登录访客页面通常携带 USER_ID:"0"
  if (!userId || userId === '0') {
    return null;
  }

  const nameMatch =
    html.match(/"CurrentUserInitialData"[\s\S]{0,600}?"NAME"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/) ||
    html.match(/"NAME"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/) ||
    html.match(/"SHORT_NAME"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);

  const avatarMatch =
    html.match(/"profile_pic_uri"\s*:\s*"([^"]+)"/i) ||
    html.match(/"profilePicLarge"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/);

  const name = unescapeFbString(nameMatch?.[1] || '').trim();
  const avatarUrl = unescapeFbString(avatarMatch?.[1] || '').trim();

  return {
    userId,
    username: userId,
    name: name || `Facebook (${userId})`,
    avatarUrl,
  };
};

const getMediaInfo = async () => {
  try {
    const response = await fetchWithTimeout(Api.MediaInfo);
    if (!response || !response.ok) {
      return null;
    }
    if (response.url && /\/login(\.php)?/i.test(response.url)) {
      return null;
    }
    const body = await response.text();
    return parseFacebookMetaInfo(body);
  } catch (error) {
    console.warn('[FacebookMeta] 获取登录态失败:', error);
    return null;
  }
};

export const facebookMetaInfo = {
  getMediaInfo,
};
