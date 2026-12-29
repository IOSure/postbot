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

export const youtubeVideoPublisher = async (data: any) => {
  const contentData = data?.data || {};

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const stripHtml = (html: string): string => {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    return (div.textContent || div.innerText || '').trim();
  };

  const observeElement = (selectors: string[], timeout = 15000): Promise<HTMLElement | null> => {
    return new Promise((resolve) => {
      const find = (): HTMLElement | null => {
        for (const selector of selectors) {
          const el = document.querySelector(selector) as HTMLElement | null;
          if (el) return el;
        }
        return null;
      };

      const existing = find();
      if (existing) {
        resolve(existing);
        return;
      }

      const observer = new MutationObserver(() => {
        const found = find();
        if (found) {
          observer.disconnect();
          resolve(found);
        }
      });

      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }

      setTimeout(() => {
        observer.disconnect();
        resolve(find());
      }, timeout);
    });
  };

  const fillYtTextbox = async (el: HTMLElement, text: string) => {
    el.focus();
    await sleep(200);
    el.textContent = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // 若上传弹窗尚未打开，点击 YouTube Studio 顶部创建/上传按钮
  const existingFileInput = document.querySelector('ytcp-uploads-file-picker input[type="file"]');
  if (!existingFileInput) {
    const createBtn = await observeElement(
      [
        'ytcp-button#upload-icon',
        '#upload-icon',
        '#create-icon',
        'button[aria-label="Upload videos"]',
        'button[aria-label="上传视频"]',
      ],
      10000
    );
    if (createBtn) {
      createBtn.click();
      await sleep(800);
      const uploadMenuItem = document.querySelector('#text-item-0') as HTMLElement | null;
      if (uploadMenuItem) {
        uploadMenuItem.click();
        await sleep(800);
      }
    }
  }

  const videoData = contentData?.videoData;
  if (videoData?.objectUrl) {
    const fileInput = (await observeElement(
      ['ytcp-uploads-file-picker input[type="file"]', 'input[type="file"][name="Filedata"]', 'input[type="file"]'],
      15000
    )) as HTMLInputElement | null;

    if (fileInput) {
      try {
        const res = await fetch(videoData.objectUrl);
        const blob = await res.blob();
        const file = new File([blob], videoData.name || 'youtube_video.mp4', {
          type: videoData.type || blob.type || 'video/mp4',
        });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(3000);
      } catch (error) {
        console.warn('[YouTubePublisher] 注入视频文件失败:', error);
      }
    }
  }

  const titleBox = await observeElement(
    [
      'ytcp-video-title #textbox[contenteditable="true"]',
      '#textbox[aria-label*="title" i]',
      '#textbox[aria-label*="标题"]',
    ],
    15000
  );

  const titleText = (contentData?.title || '').trim().slice(0, 100);
  if (titleBox && titleText) {
    await fillYtTextbox(titleBox, titleText);
  }

  const descBox = await observeElement(
    [
      'ytcp-video-description #textbox[contenteditable="true"]',
      '#textbox[aria-label*="Tell viewers" i]',
      '#textbox[aria-label*="向观众介绍"]',
    ],
    8000
  );

  const descText = ((contentData?.description || '').trim() || stripHtml(contentData?.content || '')).slice(0, 5000);
  if (descBox && descText) {
    await fillYtTextbox(descBox, descText);
  }

  const coverList =
    Array.isArray(contentData?.horizontalCover) && contentData.horizontalCover.length > 0
      ? contentData.horizontalCover
      : Array.isArray(contentData?.cover)
      ? contentData.cover
      : [];

  if (coverList.length > 0) {
    const firstCover = coverList[0];
    const thumbInput = document.querySelector('#file-loader[type="file"]') as HTMLInputElement | null;
    if (thumbInput && firstCover?.objectUrl) {
      try {
        const res = await fetch(firstCover.objectUrl);
        const blob = await res.blob();
        const file = new File([blob], firstCover.name || 'thumbnail.jpg', {
          type: firstCover.type || blob.type || 'image/jpeg',
        });
        const dt = new DataTransfer();
        dt.items.add(file);
        thumbInput.files = dt.files;
        thumbInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(1000);
      } catch (error) {
        console.warn('[YouTubePublisher] 上传缩略图失败:', error);
      }
    }
  }

  if (Boolean(contentData?.isAutoPublish)) {
    await sleep(2000);
    // 逐步点击 Next 直到 Done/Publish 按钮可用
    for (let step = 0; step < 3; step++) {
      const nextBtn = document.querySelector('ytcp-button#next-button') as HTMLElement | null;
      if (nextBtn) {
        nextBtn.click();
        await sleep(1000);
      }
    }
    const doneBtn = document.querySelector('ytcp-button#done-button') as HTMLElement | null;
    if (doneBtn) {
      doneBtn.click();
    }
  }
};
