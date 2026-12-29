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
  MediaInfo: platformMetas.linkedin.mediaInfoUrl,
  FeedPage: platformMetas.linkedin.homepage,
};

const unescapeText = (val: string): string => {
  if (!val) return '';
  return val
    .replace(/\\\//g, '/')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
};

export const parseLinkedInMetaInfo = (payload: string | Record<string, any> | null | undefined) => {
  if (!payload) {
    return null;
  }

  if (typeof payload === 'object') {
    const profile =
      payload?.miniProfile ||
      payload?.data?.miniProfile ||
      (Array.isArray(payload?.included)
        ? payload.included.find((item: any) => item?.publicIdentifier || item?.firstName)
        : null) ||
      payload;

    if (!profile || typeof profile !== 'object') {
      return null;
    }

    const firstName = profile.firstName || '';
    const lastName = profile.lastName || '';
    const publicId = profile.publicIdentifier || '';
    const entityUrn = profile.entityUrn || profile.objectUrn || (payload.plainId ? String(payload.plainId) : '');
    const fullName = [firstName, lastName].filter(Boolean).join(' ').trim() || publicId;

    if (!publicId && !fullName && !entityUrn) {
      return null;
    }

    const vectorImage = profile?.picture?.['com.linkedin.common.VectorImage'];
    let avatarUrl = '';
    if (vectorImage?.rootUrl && Array.isArray(vectorImage?.artifacts) && vectorImage.artifacts.length > 0) {
      const artifact = vectorImage.artifacts[vectorImage.artifacts.length - 1];
      avatarUrl = `${vectorImage.rootUrl}${artifact?.fileIdentifyingUrlPathSegment || ''}`;
    }

    return {
      userId: String(entityUrn || publicId),
      username: String(publicId),
      name: String(fullName || publicId || entityUrn),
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
      return parseLinkedInMetaInfo(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }

  // LinkedIn Feed HTML 兜底解析（排除登录页）
  if (/id="session_key"/i.test(trimmed) || /name="session_password"/i.test(trimmed)) {
    return null;
  }

  const publicIdMatch = trimmed.match(/"publicIdentifier"\s*:\s*"([^"]+)"/);
  const firstNameMatch = trimmed.match(/"firstName"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
  const lastNameMatch = trimmed.match(/"lastName"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
  const plainIdMatch = trimmed.match(/"plainId"\s*:\s*(\d+)/);

  const username = unescapeText(publicIdMatch?.[1] || '');
  const firstName = unescapeText(firstNameMatch?.[1] || '');
  const lastName = unescapeText(lastNameMatch?.[1] || '');
  const userId = plainIdMatch?.[1] || username;
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim() || username;

  if (!userId && !username) {
    return null;
  }

  return {
    userId,
    username,
    name: fullName || userId,
    avatarUrl: '',
  };
};

const getMediaInfo = async () => {
  try {
    const apiRes = await fetchWithTimeout(Api.MediaInfo, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (apiRes && apiRes.ok) {
      const text = await apiRes.text();
      const parsed = parseLinkedInMetaInfo(text);
      if (parsed) {
        return parsed;
      }
    }

    // Voyager API 需要 csrf-token 时回退解析 Feed HTML
    const feedRes = await fetchWithTimeout(Api.FeedPage);
    if (!feedRes || !feedRes.ok) {
      return null;
    }
    if (feedRes.url && /\/(uas\/)?login|\/authwall|\/checkpoint/i.test(feedRes.url)) {
      return null;
    }
    const html = await feedRes.text();
    return parseLinkedInMetaInfo(html);
  } catch (error) {
    console.warn('[LinkedInMeta] 获取登录态失败:', error);
    return null;
  }
};

export const linkedinMetaInfo = {
  getMediaInfo,
};
