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

import { reactive } from 'vue';

export const platformMetas: Record<string, any> = reactive({
  x: {
    platformName: 'X (Twitter)',
    name: 'X (Twitter)',
    code: 'x',
    site: 'https://x.com/',
    homepage: 'https://x.com/home',
    mediaInfoUrl: 'https://x.com/home',
    faviconUrl: 'https://abs.twimg.com/favicons/twitter.3.ico',
    icon: '',
    tags: ['EN'],
    sort: 201,
    status: 'enabled',
  },
  facebook: {
    platformName: 'Facebook',
    name: 'Facebook',
    code: 'facebook',
    site: 'https://www.facebook.com/',
    homepage: 'https://www.facebook.com/',
    mediaInfoUrl: 'https://www.facebook.com/me',
    faviconUrl: 'https://www.facebook.com/favicon.ico',
    icon: '',
    tags: ['EN'],
    sort: 202,
    status: 'enabled',
  },
  instagram: {
    platformName: 'Instagram',
    name: 'Instagram',
    code: 'instagram',
    site: 'https://www.instagram.com/',
    homepage: 'https://www.instagram.com/',
    mediaInfoUrl: 'https://www.instagram.com/',
    faviconUrl: 'https://www.instagram.com/favicon.ico',
    icon: '',
    tags: ['EN'],
    sort: 203,
    status: 'enabled',
  },
  tiktok: {
    platformName: 'TikTok',
    name: 'TikTok',
    code: 'tiktok',
    site: 'https://www.tiktok.com/',
    homepage: 'https://www.tiktok.com/creator-center/upload',
    mediaInfoUrl: 'https://www.tiktok.com/passport/web/account/info/',
    faviconUrl: 'https://www.tiktok.com/favicon.ico',
    icon: '',
    tags: ['EN'],
    sort: 204,
    status: 'enabled',
  },
  youtube: {
    platformName: 'YouTube',
    name: 'YouTube',
    code: 'youtube',
    site: 'https://www.youtube.com/',
    homepage: 'https://studio.youtube.com/',
    mediaInfoUrl: 'https://www.youtube.com/',
    faviconUrl: 'https://www.youtube.com/favicon.ico',
    icon: '',
    tags: ['EN'],
    sort: 205,
    status: 'enabled',
  },
  linkedin: {
    platformName: 'LinkedIn',
    name: 'LinkedIn',
    code: 'linkedin',
    site: 'https://www.linkedin.com/',
    homepage: 'https://www.linkedin.com/feed/',
    mediaInfoUrl: 'https://www.linkedin.com/voyager/api/me',
    faviconUrl: 'https://static.licdn.com/aero-v1/sc/h/al2o9zrvru7aqj8e1x2rzsrca',
    icon: '',
    tags: ['EN'],
    sort: 206,
    status: 'enabled',
  },
});

const createPlatform = (type: string, code: string, customProps: Record<string, any> = {}) => {
  const meta = platformMetas[code];
  if (!meta) {
    throw new Error(`Platform meta not found for code: ${code}`);
  }
  return reactive({
    type,
    ...meta,
    ...customProps,
  });
};

export const platforms = reactive({
  article: {
    linkedin: createPlatform('article', 'linkedin', {
      name: 'LinkedIn (文章)',
      publishUrl: 'https://www.linkedin.com/article/new/',
      sort: 206,
      status: 'enabled',
    }),
  },
  moment: {
    x: createPlatform('moment', 'x', {
      name: 'X (Twitter)',
      publishUrl: 'https://x.com/compose/post',
      sort: 201,
      status: 'enabled',
    }),
    facebook: createPlatform('moment', 'facebook', {
      name: 'Facebook',
      publishUrl: 'https://www.facebook.com/',
      sort: 202,
      status: 'enabled',
    }),
    instagram: createPlatform('moment', 'instagram', {
      name: 'Instagram (图文)',
      publishUrl: 'https://www.instagram.com/',
      sort: 203,
      status: 'enabled',
    }),
    linkedin: createPlatform('moment', 'linkedin', {
      name: 'LinkedIn (动态)',
      publishUrl: 'https://www.linkedin.com/feed/',
      sort: 206,
      status: 'enabled',
    }),
  },
  video: {
    instagram: createPlatform('video', 'instagram', {
      name: 'Instagram (视频)',
      publishUrl: 'https://www.instagram.com/',
      sort: 203,
      status: 'enabled',
    }),
    tiktok: createPlatform('video', 'tiktok', {
      name: 'TikTok',
      publishUrl: 'https://www.tiktok.com/creator-center/upload',
      sort: 204,
      status: 'enabled',
    }),
    youtube: createPlatform('video', 'youtube', {
      name: 'YouTube',
      publishUrl: 'https://studio.youtube.com/',
      sort: 205,
      status: 'enabled',
    }),
  },
});

export const getPlatforms = () => {
  return platforms;
};
