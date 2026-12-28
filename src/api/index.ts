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
import { getTrustedDomains, setTrustedDomains } from "~stores"

import { appId } from "~config/config";

export const getHeaders = () => {
  return {
    'Content-Type': 'application/json',
    'App-Id': appId,
  };
};

const initDefaultTrustedDomains = async() => {
    const trustedDomains = await getTrustedDomains();
    if (!trustedDomains) {
      await setTrustedDomains([
        {
          id: crypto.randomUUID(),
          domain: 'exmay.com',
        },
      ]);
    }
  }

export const initPostBot = async() => {

    await initDefaultTrustedDomains();
}

export const startPostBot = async(_intervalTime: number) => {
    // 本地免登录模式：不再向远端 exmay 服务上报客户端状态
}