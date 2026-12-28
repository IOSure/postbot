<!--
  Copyright (c) 2025-2099 GitCoffee All Rights Reserved.

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0
-->
<template>
  <div>
    <div class="task-header">
      <span class="task-title">本地历史任务</span>
      <Button v-if="list.length > 0" type="link" size="small" danger @click="handleClear">
        清空记录
      </Button>
    </div>
    <List
      class="em-loadmore-list"
      :loading="initLoading"
      itemLayout="horizontal"
      :dataSource="list"
      :locale="{ emptyText: '暂无本地同步任务记录' }"
    >
      <template #loadMore>
        <div
          v-if="!initLoading && !loading && list.length > 0"
          :style="{ textAlign: 'center', marginTop: '12px', height: '32px', lineHeight: '32px' }"
        >
          <Button v-if="state.hasNextPage" @click="onLoadMore">加载更多</Button>
          <span v-else style="color: #999; font-size: 12px;">已加载全部</span>
        </div>
      </template>
      <template #renderItem="{ item }">
        <ListItem>
          <Skeleton avatar :title="false" :loading="!!item.loading" active>
            <ListItemMeta>
              <template #title>
                <span>{{ item.name }}</span>
              </template>
              <template #description>
                <div class="task-meta">
                  <Tag color="purple">{{ mediaTypeLabel(item.mediaType) }}</Tag>
                  <span class="task-platforms">
                    {{ (item.platformNames || item.platformCodes || []).join(' / ') }}
                  </span>
                </div>
                <div class="task-time">{{ formatTime(item.createdAt) }}</div>
              </template>
              <template #avatar>
                <Avatar :src="iconUrl" />
              </template>
            </ListItemMeta>
          </Skeleton>
        </ListItem>
      </template>
    </List>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue';
import 'ant-design-vue/dist/reset.css';
import { List, Skeleton, Button, Avatar, ListItem, ListItemMeta, Tag } from 'ant-design-vue';
import dayjs from 'dayjs';
import iconUrl from '~assets/icon.png';
import { listApi } from '~api/media/task.api';
import {
  clearLocalTasks,
  LOCAL_TASKS_STORAGE_KEY,
  type LocalTaskRecord,
} from '~stores/localTasks';

const state = reactive({
  pageNo: 1,
  pageSize: 10,
  hasNextPage: false,
});

const initLoading = ref(true);
const loading = ref(false);
const list = ref<LocalTaskRecord[]>([]);

const mediaTypeMap: Record<string, string> = {
  article: '文章',
  moment: '动态/图文',
  video: '视频',
  audio: '音频',
};

const mediaTypeLabel = (type: string) => mediaTypeMap[type] || type || '文章';

const formatTime = (iso?: string) => {
  if (!iso) return '';
  return dayjs(iso).format('YYYY-MM-DD HH:mm:ss');
};

const loadList = async (reset = false) => {
  if (reset) {
    state.pageNo = 1;
  }
  loading.value = true;
  try {
    const res = await listApi({
      pageNo: state.pageNo,
      pageSize: state.pageSize,
    });
    const data = res?.data || { list: [], hasNextPage: false };
    const incoming = Array.isArray(data.list) ? data.list : [];
    list.value = reset ? incoming : [...list.value, ...incoming];
    state.hasNextPage = Boolean(data.hasNextPage);
  } catch (err) {
    console.warn('加载本地任务列表失败:', err);
    if (reset) {
      list.value = [];
    }
    state.hasNextPage = false;
  } finally {
    initLoading.value = false;
    loading.value = false;
    nextTick(() => {
      window.dispatchEvent(new Event('resize'));
    });
  }
};

const onLoadMore = () => {
  state.pageNo += 1;
  loadList(false);
};

const handleClear = async () => {
  await clearLocalTasks();
  await loadList(true);
};

const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
  if (changes[LOCAL_TASKS_STORAGE_KEY]) {
    loadList(true);
  }
};

onMounted(() => {
  loadList(true);
  chrome.storage.onChanged.addListener(handleStorageChange);
});

onUnmounted(() => {
  chrome.storage.onChanged.removeListener(handleStorageChange);
});
</script>

<style scoped>
.task-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 4px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 8px;
}

.task-title {
  font-weight: 600;
  font-size: 14px;
}

.em-loadmore-list {
  min-height: 240px;
}

.task-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
}

.task-platforms {
  font-size: 12px;
  color: #4b5563;
}

.task-time {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}
</style>
