<!--
  Copyright (c) 2025-2099 GitCoffee All Rights Reserved.

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0
-->
<template>
  <div class="workbench-page">
    <header class="workbench-header">
      <div class="brand">
        <img :src="iconUrl" alt="PostBot" class="brand-logo" />
        <div>
          <div class="brand-title">
            PostBot 本地发布工作台
            <Tag color="green" style="margin-left: 8px;">免登录模式</Tag>
          </div>
          <div class="brand-subtitle">
            无需登录 PostBot/Exmay 账号 · 直接复用浏览器中已登录的各媒体平台会话一键同步
          </div>
        </div>
      </div>

      <div class="header-actions">
        <Button :loading="metaLoading" @click="refreshMetaInfo">
          <template #icon><ReloadOutlined /></template>
          刷新平台登录态
        </Button>
        <Button @click="handleClearDraft">
          <template #icon><DeleteOutlined /></template>
          清空草稿
        </Button>
        <Button
          type="primary"
          size="large"
          class="publish-btn"
          :loading="publishing"
          @click="handlePublish"
        >
          <template #icon><SendOutlined /></template>
          一键同步发布 ({{ selectedPlatformCodes.length }})
        </Button>
      </div>
    </header>

    <main class="workbench-main">
      <!-- 左侧：内容编辑区 -->
      <section class="editor-panel">
        <Card :bordered="false" class="panel-card">
          <Tabs v-model:activeKey="mediaType" @change="onMediaTypeChange">
            <TabPane key="article" tab="文章" />
            <TabPane key="moment" tab="动态 / 图文" />
            <TabPane key="video" tab="视频" />
            <TabPane key="audio" tab="音频" />
          </Tabs>

          <div class="form-section">
            <label class="field-label">标题</label>
            <Input
              v-model:value="form.title"
              size="large"
              placeholder="请输入内容标题"
              allow-clear
            />
          </div>

          <!-- 文章 / 动态正文编辑器 -->
          <div v-if="mediaType === 'article' || mediaType === 'moment'" class="form-section">
            <div class="field-label-row">
              <label class="field-label">
                {{ mediaType === 'article' ? '正文内容（支持富文本粘贴与 HTML 源码编辑）' : '动态文案' }}
              </label>
              <RadioGroup v-model:value="editorMode" size="small" button-style="solid">
                <RadioButton value="visual">可视化编辑</RadioButton>
                <RadioButton value="html">HTML 源码</RadioButton>
              </RadioGroup>
            </div>

            <div
              v-show="editorMode === 'visual'"
              ref="richEditorRef"
              class="rich-editor"
              contenteditable="true"
              data-placeholder="在此输入或直接粘贴图文内容，或通过页面悬浮按钮/右键菜单自动提取网页正文..."
              @input="onRichEditorInput"
            ></div>

            <Textarea
              v-show="editorMode === 'html'"
              v-model:value="form.content"
              :rows="14"
              placeholder="支持直接编辑 HTML 内容..."
              @change="syncHtmlToVisual"
            />
          </div>

          <!-- 视频 / 音频简介 -->
          <div v-if="mediaType === 'video' || mediaType === 'audio'" class="form-section">
            <label class="field-label">简介 / 描述</label>
            <Textarea
              v-model:value="form.description"
              :rows="5"
              placeholder="请输入视频或音频简介描述"
            />
          </div>

          <!-- 视频文件上传 -->
          <div v-if="mediaType === 'video'" class="form-section">
            <label class="field-label">视频文件（建议不超过 50MB，浏览器内直传）</label>
            <div class="file-picker-row">
              <input type="file" accept="video/*" @change="onVideoFileChange" />
              <Tag v-if="form.videoData" color="blue" closable @close="form.videoData = null">
                {{ form.videoData.name }}
              </Tag>
            </div>
          </div>

          <!-- 音频文件上传 -->
          <div v-if="mediaType === 'audio'" class="form-section">
            <label class="field-label">音频文件（建议不超过 50MB，浏览器内直传）</label>
            <div class="file-picker-row">
              <input type="file" accept="audio/*" @change="onAudioFileChange" />
              <Tag v-if="form.audioData" color="blue" closable @close="form.audioData = null">
                {{ form.audioData.name }}
              </Tag>
            </div>
          </div>

          <!-- 封面图片 -->
          <div class="form-section">
            <div class="field-label-row">
              <label class="field-label">封面图（可选，支持本地上传或图片链接）</label>
              <Button v-if="form.cover.length > 0" type="link" size="small" danger @click="form.cover = []">
                清空封面
              </Button>
            </div>
            <div class="media-input-row">
              <input type="file" accept="image/*" @change="onCoverFileChange" />
              <Input
                v-model:value="coverUrlInput"
                placeholder="或输入封面图片 URL 后点击添加"
                style="max-width: 340px;"
                @pressEnter="addCoverUrl"
              />
              <Button size="small" @click="addCoverUrl">添加封面</Button>
            </div>
            <div v-if="form.cover.length > 0" class="thumb-list">
              <div v-for="(img, idx) in form.cover" :key="idx" class="thumb-item">
                <img :src="img.objectUrl || img.url || img.src" :alt="img.name || 'cover'" />
                <button class="thumb-remove" type="button" @click="form.cover.splice(idx, 1)">×</button>
              </div>
            </div>
          </div>

          <!-- 图文配图列表（动态/图文或提取图片） -->
          <div v-if="mediaType === 'moment' || form.images.length > 0 || form.contentImages.length > 0" class="form-section">
            <div class="field-label-row">
              <label class="field-label">
                配图列表（共 {{ form.images.length }} 张{{ form.contentImages.length ? `，正文提取图片 ${form.contentImages.length} 张` : '' }}）
              </label>
              <Button v-if="form.images.length > 0" type="link" size="small" danger @click="form.images = []">
                清空配图
              </Button>
            </div>
            <div class="media-input-row">
              <input type="file" accept="image/*" multiple @change="onMomentImagesChange" />
              <Input
                v-model:value="imageUrlInput"
                placeholder="或输入图片 URL 后点击添加"
                style="max-width: 340px;"
                @pressEnter="addImageUrl"
              />
              <Button size="small" @click="addImageUrl">添加图片</Button>
            </div>
            <div v-if="form.images.length > 0" class="thumb-list">
              <div v-for="(img, idx) in form.images" :key="idx" class="thumb-item">
                <img :src="img.objectUrl || img.url || img.src" :alt="img.name || 'image'" />
                <button class="thumb-remove" type="button" @click="form.images.splice(idx, 1)">×</button>
              </div>
            </div>
          </div>

          <div class="publish-options">
            <Switch v-model:checked="form.isAutoPublish" />
            <span class="option-text">
              填充后自动点击各平台「发布」按钮（默认关闭：仅自动填充标题/正文/图片，由您在打开的标签页确认后手动发布）
            </span>
          </div>
        </Card>
      </section>

      <!-- 右侧：平台选择与本地任务记录 -->
      <aside class="platform-panel">
        <Card :bordered="false" class="panel-card">
          <div class="platform-header">
            <div class="platform-title">
              选择目标平台（{{ filteredPlatforms.length }} 个可用，已检测到 {{ loggedInCount }} 个登录态）
            </div>
            <div class="platform-toolbar">
              <Button size="small" type="link" @click="selectLoggedInPlatforms">全选已登录</Button>
              <Button size="small" type="link" @click="selectAllPlatforms">全选</Button>
              <Button size="small" type="link" @click="selectedPlatformCodes = []">清空</Button>
            </div>
          </div>

          <div class="platform-region-filter">
            <RadioGroup v-model:value="regionFilter" size="small" button-style="solid">
              <RadioButton value="all">全部 ({{ currentPlatforms.length }})</RadioButton>
              <RadioButton value="CN">国内平台 ({{ cnPlatformsCount }})</RadioButton>
              <RadioButton value="EN">国际平台(EN) ({{ enPlatformsCount }})</RadioButton>
            </RadioGroup>
          </div>

          <Alert
            type="info"
            show-icon
            style="margin-bottom: 12px;"
            message="平台状态说明"
            description="本扩展无需登录 PostBot 账号；国内外目标平台（含知乎、公众号、掘金及 X/Facebook/Instagram/TikTok/YouTube/LinkedIn）均直接复用当前浏览器已登录的 Cookie 会话。"
          />

          <div v-if="platformsLoading" class="loading-box">
            <Spin tip="正在加载本地平台列表..." />
          </div>

          <div v-else-if="filteredPlatforms.length === 0" class="loading-box">
            <Empty description="当前筛选分类下暂无支持该内容类型的平台">
              <Button size="small" @click="regionFilter = 'all'">查看全部平台</Button>
            </Empty>
          </div>

          <div v-else class="platform-grid">
            <div
              v-for="platform in filteredPlatforms"
              :key="platform.code"
              class="platform-card"
              :class="{ selected: selectedPlatformCodes.includes(platform.code) }"
              @click="togglePlatform(platform.code)"
            >
              <div class="platform-card-top">
                <Checkbox
                  :checked="selectedPlatformCodes.includes(platform.code)"
                  @click.stop
                  @change="() => togglePlatform(platform.code)"
                />
                <img
                  v-if="platform.faviconUrl"
                  :src="platform.faviconUrl"
                  :alt="platform.name"
                  class="platform-favicon"
                  @error="onFaviconError"
                />
                <span class="platform-name">{{ platform.name || platform.platformName }}</span>
                <Tag v-if="isEnPlatform(platform)" color="geekblue" class="region-tag">EN</Tag>
              </div>

              <div class="platform-card-bottom">
                <template v-if="getPlatformAccount(platform.code)">
                  <Tag color="success" class="status-tag">
                    已登录: {{ getPlatformAccountName(platform.code) }}
                  </Tag>
                </template>
                <template v-else>
                  <Tag class="status-tag">未检测到登录</Tag>
                  <a
                    v-if="platform.homepage || platform.site"
                    :href="platform.homepage || platform.site"
                    target="_blank"
                    rel="noreferrer"
                    class="login-link"
                    @click.stop
                  >
                    去平台登录
                  </a>
                </template>
              </div>
            </div>
          </div>
        </Card>

        <Card :bordered="false" class="panel-card" style="margin-top: 16px;">
          <div class="platform-header">
            <div class="platform-title">最近本地同步记录</div>
            <Button v-if="recentTasks.length > 0" size="small" type="link" danger @click="handleClearTasks">
              清空
            </Button>
          </div>
          <Empty v-if="recentTasks.length === 0" description="暂无本地同步记录" />
          <div v-else class="recent-task-list">
            <div v-for="task in recentTasks" :key="task.id" class="recent-task-item">
              <div class="recent-task-name">{{ task.name }}</div>
              <div class="recent-task-meta">
                <Tag color="purple">{{ mediaTypeLabel(task.mediaType) }}</Tag>
                <span>{{ (task.platformNames || task.platformCodes || []).join('、') }}</span>
              </div>
              <div class="recent-task-time">{{ formatTime(task.createdAt) }}</div>
            </div>
          </div>
        </Card>
      </aside>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import 'ant-design-vue/dist/reset.css';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Empty,
  Input,
  RadioButton,
  RadioGroup,
  Spin,
  Switch,
  TabPane,
  Tabs,
  Tag,
  Textarea,
  message,
} from 'ant-design-vue';
import { DeleteOutlined, ReloadOutlined, SendOutlined } from '@ant-design/icons-vue';
import dayjs from 'dayjs';
import iconUrl from '~assets/icon.png';
import { POSTBOT_ACTION } from '~message/postbot.action';
import { listApi } from '~api/media/task.api';
import {
  clearLocalDraft,
  clearLocalTasks,
  LOCAL_TASKS_STORAGE_KEY,
  loadLocalDraft,
  saveLocalDraft,
  type LocalTaskRecord,
} from '~stores/localTasks';

interface MediaFileItem {
  name?: string;
  type?: string;
  url?: string;
  src?: string;
  objectUrl?: string;
}

interface PlatformItem {
  type: string;
  code: string;
  name: string;
  platformName?: string;
  site?: string;
  homepage?: string;
  faviconUrl?: string;
  tags?: string[];
  sort?: number;
  status?: string;
}

const mediaType = ref<'article' | 'moment' | 'video' | 'audio'>('article');
const editorMode = ref<'visual' | 'html'>('visual');
const regionFilter = ref<'all' | 'CN' | 'EN'>('all');
const richEditorRef = ref<HTMLElement | null>(null);

const platformsByType = ref<Record<string, Record<string, PlatformItem>>>({});
const metaInfoList = ref<Record<string, any>>({});
const selectedPlatformCodes = ref<string[]>([]);

const platformsLoading = ref(false);
const metaLoading = ref(false);
const publishing = ref(false);

const coverUrlInput = ref('');
const imageUrlInput = ref('');
const recentTasks = ref<LocalTaskRecord[]>([]);

const form = reactive<{
  title: string;
  content: string;
  description: string;
  cover: MediaFileItem[];
  images: MediaFileItem[];
  contentImages: MediaFileItem[];
  videoData: MediaFileItem | null;
  audioData: MediaFileItem | null;
  isAutoPublish: boolean;
}>({
  title: '',
  content: '',
  description: '',
  cover: [],
  images: [],
  contentImages: [],
  videoData: null,
  audioData: null,
  isAutoPublish: false,
});

const mediaTypeLabels: Record<string, string> = {
  article: '文章',
  moment: '动态/图文',
  video: '视频',
  audio: '音频',
};

const mediaTypeLabel = (type: string) => mediaTypeLabels[type] || type;
const formatTime = (iso?: string) => (iso ? dayjs(iso).format('YYYY-MM-DD HH:mm:ss') : '');

const onFaviconError = (event: Event) => {
  const target = event.target as HTMLImageElement | null;
  if (target) {
    target.style.display = 'none';
  }
};

const isEnPlatform = (platform: PlatformItem): boolean => {
  return Array.isArray(platform?.tags) && platform.tags.includes('EN');
};

const currentPlatforms = computed<PlatformItem[]>(() => {
  const group = platformsByType.value[mediaType.value] || {};
  return Object.values(group)
    .filter((item) => item && item.status !== 'disabled')
    .sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999));
});

const enPlatformsCount = computed(() => {
  return currentPlatforms.value.filter((p) => isEnPlatform(p)).length;
});

const cnPlatformsCount = computed(() => {
  return currentPlatforms.value.filter((p) => !isEnPlatform(p)).length;
});

const filteredPlatforms = computed<PlatformItem[]>(() => {
  if (regionFilter.value === 'EN') {
    return currentPlatforms.value.filter((p) => isEnPlatform(p));
  }
  if (regionFilter.value === 'CN') {
    return currentPlatforms.value.filter((p) => !isEnPlatform(p));
  }
  return currentPlatforms.value;
});

const getPlatformAccount = (code: string) => {
  const info = metaInfoList.value?.[code];
  if (!info || typeof info !== 'object') return null;
  if (info.name || info.nickname || info.username || info.userId || info.token || info.groups) {
    return info;
  }
  return null;
};

const getPlatformAccountName = (code: string) => {
  const info = getPlatformAccount(code);
  return info?.name || info?.nickname || info?.username || '已登录';
};

const loggedInCount = computed(() => {
  return filteredPlatforms.value.filter((p) => Boolean(getPlatformAccount(p.code))).length;
});

const sendRuntimeMessage = <T = any>(payload: Record<string, any>): Promise<T> => {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(payload, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('[Workbench] runtime message error:', chrome.runtime.lastError.message);
        resolve(null as T);
        return;
      }
      resolve(response as T);
    });
  });
};

const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

const stripHtml = (html: string) => {
  const div = document.createElement('div');
  div.innerHTML = html || '';
  return (div.textContent || div.innerText || '').trim();
};

const syncHtmlToVisual = () => {
  nextTick(() => {
    if (richEditorRef.value && richEditorRef.value.innerHTML !== form.content) {
      richEditorRef.value.innerHTML = form.content || '';
    }
  });
};

const onRichEditorInput = () => {
  if (richEditorRef.value) {
    form.content = richEditorRef.value.innerHTML;
  }
};

const loadPlatforms = async () => {
  platformsLoading.value = true;
  try {
    const res = await sendRuntimeMessage<{ platforms?: Record<string, Record<string, PlatformItem>> }>({
      type: 'request',
      action: POSTBOT_ACTION.PLATFORM_LIST,
      data: {},
    });
    if (res?.platforms) {
      platformsByType.value = res.platforms;
    }
  } finally {
    platformsLoading.value = false;
  }
};

const refreshMetaInfo = async () => {
  metaLoading.value = true;
  try {
    const res = await sendRuntimeMessage<{ metaInfoList?: Record<string, any> }>({
      type: 'request',
      action: POSTBOT_ACTION.META_INFO_LIST,
    });
    if (res?.metaInfoList) {
      metaInfoList.value = res.metaInfoList;
    }
  } finally {
    metaLoading.value = false;
  }
};

const loadRecentTasks = async () => {
  const res = await listApi({ pageNo: 1, pageSize: 10 });
  recentTasks.value = res?.data?.list || [];
};

const loadPendingOrDraft = async () => {
  const synced = await sendRuntimeMessage<any>({
    type: 'request',
    action: POSTBOT_ACTION.PUBLISH_SYNC_CONTENT,
  });

  if (synced && typeof synced === 'object' && Object.keys(synced).length > 0) {
    if (synced.mediaType && ['article', 'moment', 'video', 'audio'].includes(synced.mediaType)) {
      mediaType.value = synced.mediaType;
    }
    form.title = synced.title || '';
    form.content = synced.content || '';
    form.description = synced.description || '';
    form.contentImages = Array.isArray(synced.contentImages) ? synced.contentImages : [];
    form.images = Array.isArray(synced.images) ? synced.images : [];
    if (Array.isArray(synced.cover)) {
      form.cover = synced.cover.map((c: any) => (typeof c === 'string' ? { url: c } : c));
    }
    syncHtmlToVisual();
    message.success('已自动载入待同步内容');
    return;
  }

  const draft = await loadLocalDraft();
  if (draft) {
    if (draft.mediaType && ['article', 'moment', 'video', 'audio'].includes(draft.mediaType)) {
      mediaType.value = draft.mediaType;
    }
    form.title = draft.title || '';
    form.content = draft.content || '';
    form.description = draft.description || '';
    form.isAutoPublish = Boolean(draft.isAutoPublish);
    syncHtmlToVisual();
  }
};

const onMediaTypeChange = () => {
  const validCodes = new Set(currentPlatforms.value.map((p) => p.code));
  selectedPlatformCodes.value = selectedPlatformCodes.value.filter((code) => validCodes.has(code));
  syncHtmlToVisual();
};

const togglePlatform = (code: string) => {
  const idx = selectedPlatformCodes.value.indexOf(code);
  if (idx >= 0) {
    selectedPlatformCodes.value.splice(idx, 1);
  } else {
    selectedPlatformCodes.value.push(code);
  }
};

const selectLoggedInPlatforms = () => {
  selectedPlatformCodes.value = filteredPlatforms.value
    .filter((p) => Boolean(getPlatformAccount(p.code)))
    .map((p) => p.code);
  if (selectedPlatformCodes.value.length === 0) {
    message.info('当前筛选下暂未检测到已登录平台，请先在浏览器登录目标媒体平台后点击「刷新平台登录态」');
  }
};

const selectAllPlatforms = () => {
  selectedPlatformCodes.value = filteredPlatforms.value.map((p) => p.code);
};

const onCoverFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await fileToDataUrl(file);
    form.cover = [{ name: file.name, type: file.type, objectUrl: dataUrl, url: dataUrl }];
  } catch {
    message.error('读取封面图片失败');
  } finally {
    input.value = '';
  }
};

const addCoverUrl = () => {
  const url = coverUrlInput.value.trim();
  if (!url) return;
  form.cover.push({ url, src: url });
  coverUrlInput.value = '';
};

const onMomentImagesChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  for (const file of files) {
    try {
      const dataUrl = await fileToDataUrl(file);
      form.images.push({ name: file.name, type: file.type, objectUrl: dataUrl, url: dataUrl });
    } catch {
      message.error(`读取图片 ${file.name} 失败`);
    }
  }
  input.value = '';
};

const addImageUrl = () => {
  const url = imageUrlInput.value.trim();
  if (!url) return;
  form.images.push({ url, src: url });
  imageUrlInput.value = '';
};

const onVideoFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (file.size > 60 * 1024 * 1024) {
    message.warning('视频文件较大（超过 60MB），浏览器内联转换可能较慢');
  }
  try {
    const dataUrl = await fileToDataUrl(file);
    form.videoData = { name: file.name, type: file.type, objectUrl: dataUrl };
  } catch {
    message.error('读取视频文件失败');
  } finally {
    input.value = '';
  }
};

const onAudioFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await fileToDataUrl(file);
    form.audioData = { name: file.name, type: file.type, objectUrl: dataUrl };
  } catch {
    message.error('读取音频文件失败');
  } finally {
    input.value = '';
  }
};

const handleClearDraft = async () => {
  form.title = '';
  form.content = '';
  form.description = '';
  form.cover = [];
  form.images = [];
  form.contentImages = [];
  form.videoData = null;
  form.audioData = null;
  form.isAutoPublish = false;
  syncHtmlToVisual();
  await clearLocalDraft();
  message.success('草稿已清空');
};

const handleClearTasks = async () => {
  await clearLocalTasks();
  await loadRecentTasks();
};

const handlePublish = async () => {
  if (selectedPlatformCodes.value.length === 0) {
    message.warning('请至少选择一个目标发布平台');
    return;
  }

  if ((mediaType.value === 'article' || mediaType.value === 'moment') && !form.title.trim() && !stripHtml(form.content)) {
    message.warning('请先填写标题或正文内容');
    return;
  }

  if (mediaType.value === 'video' && !form.videoData) {
    message.warning('请先选择要上传的视频文件');
    return;
  }

  if (mediaType.value === 'audio' && !form.audioData) {
    message.warning('请先选择要上传的音频文件');
    return;
  }

  publishing.value = true;
  try {
    const toOptionalArray = <T>(items: T[]): T[] | undefined =>
      Array.isArray(items) && items.length > 0 ? items : undefined;

    const coverList = toOptionalArray(form.cover);
    const imagesList = toOptionalArray(form.images);
    const contentImagesList = toOptionalArray(form.contentImages);
    const isTextMedia = mediaType.value === 'article' || mediaType.value === 'moment';

    const plainDescription = form.description.trim() || stripHtml(form.content);
    const payload = {
      mediaType: mediaType.value,
      platformCodes: [...selectedPlatformCodes.value],
      title: form.title.trim(),
      content: form.content || form.description,
      description: plainDescription,
      cover: coverList,
      horizontalCover: coverList,
      verticalCover: coverList,
      images: isTextMedia ? imagesList : undefined,
      contentImages: isTextMedia ? contentImagesList : undefined,
      videoData: mediaType.value === 'video' && form.videoData ? form.videoData : undefined,
      audioData: mediaType.value === 'audio' && form.audioData ? form.audioData : undefined,
      isAutoPublish: form.isAutoPublish,
    };

    const res = await sendRuntimeMessage<{ ok?: boolean; count?: number }>({
      type: 'request',
      action: POSTBOT_ACTION.PUBLISH_NOW,
      data: payload,
    });

    if (res?.ok) {
      message.success(`已向 ${res.count || selectedPlatformCodes.value.length} 个平台发起同步发布，正在打开编辑页...`);
      await loadRecentTasks();
    } else {
      message.error('发起同步发布失败，请查看扩展后台日志');
    }
  } finally {
    publishing.value = false;
  }
};

watch(editorMode, (mode) => {
  if (mode === 'visual') {
    syncHtmlToVisual();
  }
});

let draftSaveTimer: ReturnType<typeof setTimeout> | null = null;
watch(
  () => [mediaType.value, form.title, form.content, form.description, form.isAutoPublish],
  () => {
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      saveLocalDraft({
        mediaType: mediaType.value,
        title: form.title,
        content: form.content,
        description: form.description,
        isAutoPublish: form.isAutoPublish,
      });
    }, 500);
  }
);

const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
  if (changes[LOCAL_TASKS_STORAGE_KEY]) {
    loadRecentTasks();
  }
};

onMounted(async () => {
  document.title = 'PostBot 本地发布工作台（免登录版）';
  chrome.storage.onChanged.addListener(handleStorageChange);
  await Promise.all([loadPlatforms(), loadRecentTasks(), loadPendingOrDraft()]);
  refreshMetaInfo();
});

onUnmounted(() => {
  chrome.storage.onChanged.removeListener(handleStorageChange);
  if (draftSaveTimer) clearTimeout(draftSaveTimer);
});
</script>

<style scoped>
.workbench-page {
  min-height: 100vh;
  background: #f5f7fb;
  color: #1f2937;
}

.workbench-header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 24px;
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-logo {
  width: 40px;
  height: 40px;
  border-radius: 10px;
}

.brand-title {
  font-size: 18px;
  font-weight: 600;
  color: #111827;
  display: flex;
  align-items: center;
}

.brand-subtitle {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.publish-btn {
  background: linear-gradient(135deg, #bd34fe 0%, #47caff 100%);
  border: none;
  font-weight: 600;
}

.workbench-main {
  max-width: 1440px;
  margin: 0 auto;
  padding: 20px 24px 40px;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(340px, 1fr);
  gap: 20px;
  align-items: start;
}

.panel-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.form-section {
  margin-bottom: 18px;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.field-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 6px;
}

.field-label-row .field-label {
  margin-bottom: 0;
}

.rich-editor {
  min-height: 360px;
  max-height: 620px;
  overflow-y: auto;
  padding: 14px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #ffffff;
  line-height: 1.75;
  font-size: 14px;
  outline: none;
}

.rich-editor:focus {
  border-color: #bd34fe;
  box-shadow: 0 0 0 2px rgba(189, 52, 254, 0.12);
}

.rich-editor:empty::before {
  content: attr(data-placeholder);
  color: #9ca3af;
}

.rich-editor :deep(img) {
  max-width: 100%;
  height: auto;
}

.media-input-row,
.file-picker-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.thumb-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.thumb-item {
  position: relative;
  width: 84px;
  height: 84px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  background: #fafafa;
}

.thumb-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-remove {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: #ffffff;
  cursor: pointer;
  line-height: 18px;
  font-size: 13px;
}

.publish-options {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.option-text {
  font-size: 12px;
  color: #6b7280;
}

.platform-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.platform-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}

.platform-toolbar {
  display: flex;
  align-items: center;
}

.platform-region-filter {
  margin-bottom: 12px;
}

.region-tag {
  margin-left: auto;
  margin-right: 0;
  font-size: 10px;
  line-height: 16px;
  padding: 0 5px;
}

.loading-box {
  padding: 40px 0;
  text-align: center;
}

.platform-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}

.platform-card {
  padding: 10px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.15s ease;
}

.platform-card:hover {
  border-color: #bd34fe;
}

.platform-card.selected {
  border-color: #bd34fe;
  background: #faf5ff;
}

.platform-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.platform-favicon {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  object-fit: contain;
}

.platform-name {
  font-size: 13px;
  font-weight: 500;
  color: #111827;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.platform-card-bottom {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.status-tag {
  margin-right: 0;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login-link {
  font-size: 11px;
  color: #7c3aed;
  white-space: nowrap;
}

.recent-task-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recent-task-item {
  padding: 10px 12px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  background: #fafafa;
}

.recent-task-name {
  font-size: 13px;
  font-weight: 500;
  color: #111827;
}

.recent-task-meta {
  margin-top: 4px;
  font-size: 12px;
  color: #4b5563;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.recent-task-time {
  margin-top: 4px;
  font-size: 11px;
  color: #9ca3af;
}

@media (max-width: 980px) {
  .workbench-main {
    grid-template-columns: 1fr;
  }
}
</style>
