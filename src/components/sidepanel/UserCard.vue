<!--
  Copyright (c) 2025-2099 GitCoffee All Rights Reserved.

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0
-->
<template>
  <div>
    <Card hoverable style="width: 100%;">
      <CardMeta :title="userInfo.nickname" :description="userInfo.profile">
        <template #avatar>
          <Avatar :src="userInfo.avatarUrl || iconUrl" :size="40" />
        </template>
      </CardMeta>
      <div class="local-mode-tags">
        <Tag color="green">免登录运行中</Tag>
        <Tag color="purple">本地同步引擎</Tag>
      </div>
    </Card>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import 'ant-design-vue/dist/reset.css';
import { Card, CardMeta, Avatar, Tag } from 'ant-design-vue';
import iconUrl from '~assets/icon.png';
import { userInfoApi } from '~api/media/user.api';

const userInfo = ref({
  nickname: '本地免登录模式',
  avatarUrl: iconUrl,
  profile: 'PostBot 本地内容同步助手 · 无需账号登录',
});

const loadUserInfo = async () => {
  try {
    const res = await userInfoApi({});
    if (res?.data) {
      userInfo.value = {
        nickname: res.data.nickname || userInfo.value.nickname,
        avatarUrl: res.data.avatarUrl || iconUrl,
        profile: res.data.profile || userInfo.value.profile,
      };
    }
  } catch (err) {
    console.warn('加载本地用户信息失败，使用默认配置:', err);
  }
};

onMounted(() => {
  loadUserInfo();
});
</script>

<style scoped>
.local-mode-tags {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
