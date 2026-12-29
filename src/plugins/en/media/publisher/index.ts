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

import { linkedinArticlePublisher } from './platform/article/linkedin.publisher';
import { xMomentPublisher } from './platform/moment/x.publisher';
import { facebookMomentPublisher } from './platform/moment/facebook.publisher';
import { instagramMomentPublisher } from './platform/moment/instagram.publisher';
import { linkedinMomentPublisher } from './platform/moment/linkedin.publisher';
import { instagramVideoPublisher } from './platform/video/instagram.publisher';
import { tiktokVideoPublisher } from './platform/video/tiktok.publisher';
import { youtubeVideoPublisher } from './platform/video/youtube.publisher';

export const publisher = {
  article: {
    linkedin: linkedinArticlePublisher,
  },
  moment: {
    x: xMomentPublisher,
    facebook: facebookMomentPublisher,
    instagram: instagramMomentPublisher,
    linkedin: linkedinMomentPublisher,
  },
  video: {
    instagram: instagramVideoPublisher,
    tiktok: tiktokVideoPublisher,
    youtube: youtubeVideoPublisher,
  },
};

export const getPublisher = () => {
  return publisher;
};
