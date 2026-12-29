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

import { PluginType } from '../types';
import type { PluginBase, PublisherConfig, PluginImplementation } from '../types';

import * as platformModule from './media/platform/index';
import * as metaModule from './media/meta/index';
import * as publisherModule from './media/publisher/index';

const pluginBase: PluginBase = {
  code: 'en',
  name: '国际媒体平台同步插件',
  version: '1.0.0',
  type: PluginType.PUBLISHER,
  description: '支持 X (Twitter)、Facebook、Instagram、TikTok、YouTube、LinkedIn 国际媒体平台发布',
  author: 'GitCoffee',
};

const pluginConfig: PublisherConfig = {
  types: ['article', 'moment', 'video'],
};

const pluginImplementation: PluginImplementation = {
  initialize: async () => {
    console.log('国际媒体平台插件(EN)初始化完成');
  },

  destroy: async () => {
    console.log('国际媒体平台插件(EN)销毁完成');
  },

  getSupportedPlatforms: () => {
    return ['x', 'facebook', 'instagram', 'tiktok', 'youtube', 'linkedin'];
  },
};

export default {
  base: pluginBase,
  config: pluginConfig,
  implementation: pluginImplementation,
  modules: {
    platform: platformModule,
    meta: metaModule,
    publisher: publisherModule,
  },
};
