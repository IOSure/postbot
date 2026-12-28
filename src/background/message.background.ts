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
import { state } from "~contents/components/postbot.data";

import { POSTBOT_ACTION } from "../message/postbot.action";

// import { checkExtensionStatus } from "~utils/extenstion";

import type { PlasmoCSConfig } from "plasmo"
import { getPlatforms } from "~media/platform";
import { getMetaInfoList } from "~media/meta";
import { windowPublish } from "~media/publisher";
import {
    addLocalTask,
    consumePendingSyncData,
    savePendingSyncData,
} from "~stores/localTasks";

const serializePlatformsMap = (platformGroup: Record<string, any> = {}) => {
    const serialized: Record<string, any> = {};
    Object.entries(platformGroup || {}).forEach(([key, item]) => {
        if (!item) return;
        serialized[key] = {
            type: item.type,
            code: item.code,
            name: item.name,
            platformName: item.platformName,
            site: item.site,
            homepage: item.homepage,
            faviconUrl: item.faviconUrl,
            icon: item.icon,
            tags: item.tags,
            sort: item.sort,
            status: item.status,
            publishUrl: typeof item.publishUrl === 'string' ? item.publishUrl : undefined,
        };
    });
    return serialized;
};

export const handleMessage = async (request, sender, sendResponse) => {
    let message: any = {};
    const data = request?.data;
    switch (request.action) {
        case POSTBOT_ACTION.CHECK_EXTENSION:
            message = {
                extensionId: chrome.runtime.id,
                localMode: true,
                // enabled: enabled,
            };
            sendResponse(message);
            break;
        case POSTBOT_ACTION.PLATFORM_LIST: {
            const platforms = getPlatforms();
            console.log('platforms', platforms);
            if (data?.type) {
                message = {
                    platforms: serializePlatformsMap(platforms[data.type]),
                };
            } else {
                const allSerialized: Record<string, any> = {};
                Object.keys(platforms || {}).forEach((mediaType) => {
                    allSerialized[mediaType] = serializePlatformsMap(platforms[mediaType]);
                });
                message = {
                    platforms: allSerialized,
                };
            }
            sendResponse(message);
            break;
        }
        case POSTBOT_ACTION.META_INFO_LIST: {
            const metaInfoList = await getMetaInfoList();
            state.metaInfoList = metaInfoList;
            message = {
                metaInfoList: metaInfoList,
            }
            console.log('message', message);
            sendResponse(message);
            break;
        }
        case POSTBOT_ACTION.PUBLISH_SYNC_DATA:
            console.debug('request.data', request.data);
            state.contentData = request.data;
            await savePendingSyncData(request.data);
            sendResponse({ ok: true });
            break;
        case POSTBOT_ACTION.PUBLISH_SYNC_CONTENT: {
            console.debug('state.contentData', state.contentData);
            const hasMemoryData =
                state.contentData &&
                typeof state.contentData === 'object' &&
                Object.keys(state.contentData).length > 0;
            message = hasMemoryData ? state.contentData : await consumePendingSyncData();
            state.contentData = null;
            if (hasMemoryData) {
                await consumePendingSyncData();
            }
            sendResponse(message || null);
            break;
        }
        case POSTBOT_ACTION.PUBLISH_NOW: {
            const mediaType = data?.mediaType || 'article';
            const platformCodes = data?.platformCodes || [];
            console.debug('platformCodes', platformCodes);
            const publishPlatforms = getPlatforms();
            console.debug('publishPlatforms', publishPlatforms);

            const typePlatforms = publishPlatforms[mediaType] || {};
            const allPlatforms: any[] = Object.values(typePlatforms);
            const checkedPlatforms = allPlatforms.filter(item => platformCodes.includes(item.code));
            console.debug('checkedPlatforms', checkedPlatforms);

            if (!state.metaInfoList || Object.keys(state.metaInfoList).length === 0) {
                try {
                    state.metaInfoList = await getMetaInfoList();
                } catch (err) {
                    console.warn('获取平台账号信息失败，继续执行发布:', err);
                }
            }

            checkedPlatforms.forEach(item => {
                item['metaInfo'] = state.metaInfoList?.[item.code];
            });

            const publishData = {
                platforms: checkedPlatforms,
                data: data,
            };

            if (checkedPlatforms.length > 0) {
                await addLocalTask({
                    name: data?.title || '未命名同步任务',
                    mediaType,
                    platformCodes: checkedPlatforms.map(item => item.code),
                    platformNames: checkedPlatforms.map(item => item.name || item.platformName || item.code),
                });
            }

            windowPublish(publishData);
            sendResponse({ ok: true, count: checkedPlatforms.length });
            break;
        }
        case 'openLocalPublish': {
            const url = chrome.runtime.getURL('tabs/publish.html');
            chrome.tabs.create({ url }, (tab) => {
                sendResponse({ ok: true, tabId: tab?.id, url });
            });
            break;
        }
        case 'fetchImage':
            let imageType = null;
            fetch(data.imageUrl)
                .then((response) => {
                    const imageName = getFileName(response);
                    // 获取图片的 Blob
                    response.blob().then((blob) => {
                        imageType = blob.type;
                        console.log('blob.type', blob.type);
                        console.log('blob.size', blob.size);

                        blob2base64(blob).then((base64data) => {
                            sendResponse({ imageName: imageName, base64data: base64data, imageType: imageType });
                        });


                    })
                })
                .catch((error) => {
                    console.error('获取图片失败:', error);
                    sendResponse({ error: error.message });
                });
            break;
        case 'checkLogin':
            sendResponse({
                isLogin: true,
                localMode: true,
            });
            break;
        default:
            break;
    }
}

const getFileName = (response) => {
    const disposition = response.headers.get('Content-Disposition');
    let filename = null;

    if (disposition && disposition.indexOf('attachment') !== -1) {
        const matches = /filename="([^;]+)"/.exec(disposition);
        if (matches != null && matches[1]) {
            filename = matches[1];
        }
    }
    return filename;
}

// function blobToArrayBuffer(blob) {
//   return new Promise((resolve, reject) => {
//     const reader = new FileReader();
//     reader.onloadend = () => resolve(reader.result);
//     reader.onerror = reject;
//     reader.readAsArrayBuffer(blob);
//   });
// }

const blob2base64 = async (blob) => {
    return new Promise((resolve, reject) => {
        // 创建 FileReader 实例
        const reader = new FileReader();

        // 读取 Blob 数据为 Base64
        reader.onloadend = () => {
            const base64data = reader.result;
            console.log(base64data); // 输出 Base64 编码的字符串
            resolve(base64data);
        };

        reader.onerror = function (e) {
            reject(e)
        };

        // 开始读取 Blob 数据
        reader.readAsDataURL(blob);
    });
}