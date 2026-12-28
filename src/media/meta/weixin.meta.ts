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
import { platformMetas } from "~media/platform";

const Api = {
    HomePage: platformMetas.weixin.homepage,
    MediaInfo: platformMetas.weixin.mediaInfoUrl,
};

const getMatchData = (match: RegExpMatchArray | null) => {
    return match ? match[1] : '';
};

const extractCommonDataBlock = (html: string): string | null => {
    if (!html || typeof html !== 'string') {
        return null;
    }

    const startIndex = html.indexOf('window.wx.commonData');
    if (startIndex === -1) {
        return null;
    }

    const scriptEndIndex = html.indexOf('</script>', startIndex);
    const snippet =
        scriptEndIndex !== -1
            ? html.slice(startIndex, scriptEndIndex)
            : html.slice(startIndex);

    const match = snippet.match(/window\.wx\.commonData\s*=\s*\{([\s\S]*?)\};/);
    return match ? match[1] : snippet;
};

const parseUserInfo = (html: string) => {
    const block = extractCommonDataBlock(html);
    if (!block) {
        return null;
    }

    const tokenMatch = block.match(/t:\s*["'](\d+)["']/);
    if (!tokenMatch || !tokenMatch[1]) {
        return null;
    }

    const aliasMatch = block.match(/alias:\s*["']([^"']*)["']/);
    const usernameMatch = block.match(/user_name:\s*["']([^"']*)["']/);
    const nicknameMatch = block.match(/nick_name:\s*["']([^"']*)["']/);
    const ticketMatch = block.match(/ticket:\s*["']([^"']*)["']/);
    const avatarMatch = block.match(/head_img:\s*["']([^"']*)["']/);

    const userInfo = {
        userId: getMatchData(aliasMatch),
        username: getMatchData(usernameMatch),
        name: getMatchData(nicknameMatch),
        token: getMatchData(tokenMatch),
        ticket: getMatchData(ticketMatch),
        avatarUrl: getMatchData(avatarMatch),
    };
    console.log('userInfo', userInfo);
    return userInfo;
};

export const getWeixinMetaInfo = (html: string) => {
    return parseUserInfo(html);
};

const getMediaInfo = async () => {
    try {
        const response = await fetch(Api.MediaInfo, {
            method: 'GET',
            credentials: 'include',
        });
        if (!response.ok) {
            return null;
        }
        const body = await response.text();
        const userInfo = parseUserInfo(body);
        console.log('userInfo', userInfo);
        return userInfo;
    } catch (error) {
        console.warn('[WeixinMeta] 获取微信公众号登录态失败:', error);
        return null;
    }
};

export const weixinMetaInfo = {
    getMediaInfo,
};
