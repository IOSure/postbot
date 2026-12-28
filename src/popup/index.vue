<!--
  Copyright (c) 2025-2099 GitCoffee All Rights Reserved.

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0
-->
<template>
  <div class="postbot-popup">
    <div class="popup-header">
      <div class="popup-brand">
        <img :src="iconUrl" alt="PostBot" class="popup-logo" />
        <div>
          <div class="popup-title">PostBot 内容同步助手</div>
          <div class="popup-subtitle">本地免登录版 · 复用浏览器平台登录态</div>
        </div>
      </div>
      <Tag color="purple">免登录</Tag>
    </div>

    <div class="popup-actions">
      <Button
        type="primary"
        block
        size="large"
        class="primary-btn"
        @click="openLocalPublish"
      >
        <template #icon><SendOutlined /></template>
        打开本地发布工作台
      </Button>

      <Button block size="middle" @click="extractAndSyncCurrentPage">
        <template #icon><SyncOutlined /></template>
        提取当前网页内容并同步
      </Button>

      <Button block size="middle" @click="handleOpenSidepanel">
        <template #icon><LayoutOutlined /></template>
        打开侧边栏助手
      </Button>
    </div>

    <div class="popup-footer">
      <span class="footer-label">页面悬浮「同步」按钮</span>
      <Switch
        v-model:checked="showFlowButton"
        size="small"
        @change="onShowFlowButtonChange"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import 'ant-design-vue/dist/reset.css';
import { Button, Switch, Tag } from 'ant-design-vue';
import { SendOutlined, SyncOutlined, LayoutOutlined } from '@ant-design/icons-vue';
import iconUrl from '~assets/icon.png';
import { openSiderPanel } from '~sidepanel/sidepanel';

const showFlowButton = ref(true);

const openLocalPublish = () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('tabs/publish.html') });
  window.close();
};

const extractAndSyncCurrentPage = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (!activeTab?.id) {
      openLocalPublish();
      return;
    }
    chrome.tabs.sendMessage(
      activeTab.id,
      { action: 'previewContent', tabTitle: activeTab.title, tabUrl: activeTab.url },
      () => {
        if (chrome.runtime.lastError) {
          // 当前标签页为系统页或未注入内容脚本时直接打开本地发布工作台
          openLocalPublish();
          return;
        }
        window.close();
      }
    );
  });
};

const handleOpenSidepanel = async () => {
  try {
    await openSiderPanel();
    window.close();
  } catch (err) {
    console.error('打开侧边栏失败:', err);
  }
};

const onShowFlowButtonChange = (checked: boolean) => {
  chrome.storage.local.set({ showFlowButton: checked });
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.id) {
        chrome.tabs.sendMessage(
          tab.id,
          { action: 'setFlowButton', showFlowButton: checked },
          () => {
            if (chrome.runtime.lastError) {
              // 忽略无 content script 的标签页
            }
          }
        );
      }
    });
  });
};

onMounted(() => {
  chrome.storage.local.get('showFlowButton', (result) => {
    if (result.showFlowButton !== undefined) {
      showFlowButton.value = result.showFlowButton;
    }
  });
});
</script>

<style scoped>
@import '~style.css';

.postbot-popup {
  width: 320px;
  padding: 16px;
  background: #ffffff;
  color: #1f2937;
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.popup-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.popup-logo {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}

.popup-title {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}

.popup-subtitle {
  font-size: 12px;
  color: #6b7280;
}

.popup-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.primary-btn {
  background: linear-gradient(135deg, #bd34fe 0%, #47caff 100%);
  border: none;
  font-weight: 500;
}

.popup-footer {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.footer-label {
  font-size: 13px;
  color: #4b5563;
}
</style>
