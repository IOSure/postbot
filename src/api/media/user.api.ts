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
import { getPostBotBaseUrl } from "~config/config";
import { getHeaders } from "../index";

export const isLoginApi = async (_params?: any) => {
    return {
        code: 0,
        message: 'success',
        data: {
            login: true,
            localMode: true,
        },
    };
}

export const userInfoApi = async (_params?: any) => {
    return {
        code: 0,
        message: 'success',
        data: {
            nickname: '本地免登录模式',
            profile: 'PostBot 本地内容同步助手 · 无需账号登录',
            avatarUrl: '',
            localMode: true,
        },
    };
}