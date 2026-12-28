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

export const LOCAL_TASKS_STORAGE_KEY = 'postbot_local_tasks';
export const PENDING_SYNC_DATA_STORAGE_KEY = 'postbot_pending_sync_data';
export const LOCAL_DRAFT_STORAGE_KEY = 'postbot_local_draft';

const MAX_LOCAL_TASKS = 50;

export interface LocalTaskRecord {
  id: string;
  name: string;
  mediaType: 'article' | 'moment' | 'video' | 'audio' | string;
  platformCodes: string[];
  platformNames: string[];
  createdAt: string;
  status: 'dispatched';
}

export interface LocalSyncContentData {
  title?: string;
  content?: string;
  description?: string;
  mediaType?: 'article' | 'moment' | 'video' | 'audio' | string;
  contentImages?: Array<{ src?: string; url?: string; name?: string; objectUrl?: string; type?: string }>;
  images?: Array<{ src?: string; url?: string; name?: string; objectUrl?: string; type?: string }>;
  cover?: Array<{ src?: string; url?: string; name?: string; objectUrl?: string; type?: string } | string>;
  sourceUrl?: string;
}

const getStorageValue = <T>(key: string): Promise<T | undefined> => {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      if (chrome.runtime.lastError) {
        console.warn(`[LocalTasks] 读取 ${key} 失败:`, chrome.runtime.lastError);
        resolve(undefined);
        return;
      }
      resolve(result[key] as T | undefined);
    });
  });
};

const setStorageValue = (key: string, value: any): Promise<void> => {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, () => {
      if (chrome.runtime.lastError) {
        console.warn(`[LocalTasks] 写入 ${key} 失败:`, chrome.runtime.lastError);
      }
      resolve();
    });
  });
};

const removeStorageValue = (key: string): Promise<void> => {
  return new Promise((resolve) => {
    chrome.storage.local.remove(key, () => {
      if (chrome.runtime.lastError) {
        console.warn(`[LocalTasks] 删除 ${key} 失败:`, chrome.runtime.lastError);
      }
      resolve();
    });
  });
};

export const getLocalTasks = async (pageNo = 1, pageSize = 10) => {
  const allTasks = (await getStorageValue<LocalTaskRecord[]>(LOCAL_TASKS_STORAGE_KEY)) || [];
  const start = Math.max(0, (pageNo - 1) * pageSize);
  const end = start + pageSize;
  const list = allTasks.slice(start, end);
  return {
    list,
    total: allTasks.length,
    hasNextPage: end < allTasks.length,
  };
};

export const addLocalTask = async (
  task: Omit<LocalTaskRecord, 'id' | 'createdAt' | 'status'>
): Promise<LocalTaskRecord> => {
  const allTasks = (await getStorageValue<LocalTaskRecord[]>(LOCAL_TASKS_STORAGE_KEY)) || [];
  const record: LocalTaskRecord = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `task_${Date.now()}`,
    name: task.name?.trim() || '未命名同步任务',
    mediaType: task.mediaType || 'article',
    platformCodes: task.platformCodes || [],
    platformNames: task.platformNames || [],
    createdAt: new Date().toISOString(),
    status: 'dispatched',
  };
  const updated = [record, ...allTasks].slice(0, MAX_LOCAL_TASKS);
  await setStorageValue(LOCAL_TASKS_STORAGE_KEY, updated);
  return record;
};

export const clearLocalTasks = async (): Promise<void> => {
  await setStorageValue(LOCAL_TASKS_STORAGE_KEY, []);
};

export const savePendingSyncData = async (data: LocalSyncContentData): Promise<void> => {
  if (!data) {
    return;
  }
  await setStorageValue(PENDING_SYNC_DATA_STORAGE_KEY, data);
};

export const consumePendingSyncData = async (): Promise<LocalSyncContentData | null> => {
  const data = await getStorageValue<LocalSyncContentData>(PENDING_SYNC_DATA_STORAGE_KEY);
  if (data) {
    await removeStorageValue(PENDING_SYNC_DATA_STORAGE_KEY);
    return data;
  }
  return null;
};

export const saveLocalDraft = async (draft: Record<string, any>): Promise<void> => {
  await setStorageValue(LOCAL_DRAFT_STORAGE_KEY, draft);
};

export const loadLocalDraft = async (): Promise<Record<string, any> | null> => {
  return (await getStorageValue<Record<string, any>>(LOCAL_DRAFT_STORAGE_KEY)) || null;
};

export const clearLocalDraft = async (): Promise<void> => {
  await removeStorageValue(LOCAL_DRAFT_STORAGE_KEY);
};
