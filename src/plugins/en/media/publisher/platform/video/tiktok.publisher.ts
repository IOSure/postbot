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

export const tiktokVideoPublisher = async (data: any) => {
  const contentData = data?.data || {};

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const stripHtml = (html: string): string => {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    return (div.textContent || div.innerText || '').trim();
  };

  const getSearchDocs = (): Document[] => {
    const docs: Document[] = [document];
    const iframes = Array.from(document.querySelectorAll('iframe')) as HTMLIFrameElement[];
    for (const frame of iframes) {
      try {
        if (frame.contentDocument) {
          docs.push(frame.contentDocument);
        }
      } catch {
        // 忽略跨域 iframe
      }
    }
    return docs;
  };

  const observeInDocs = (selectors: string[], timeout = 15000): Promise<HTMLElement | null> => {
    return new Promise((resolve) => {
      const find = (): HTMLElement | null => {
        for (const doc of getSearchDocs()) {
          for (const selector of selectors) {
            const el = doc.querySelector(selector) as HTMLElement | null;
            if (el) return el;
          }
        }
        return null;
      };

      const existing = find();
      if (existing) {
        resolve(existing);
        return;
      }

      const timer = setInterval(() => {
        const found = find();
        if (found) {
          clearInterval(timer);
          resolve(found);
        }
      }, 500);

      setTimeout(() => {
        clearInterval(timer);
        resolve(find());
      }, timeout);
    });
  };

  const videoData = contentData?.videoData;
  if (videoData?.objectUrl) {
    const fileInput = (await observeInDocs(
      ['input[type="file"][accept*="video"]', 'input[type="file"]'],
      15000
    )) as HTMLInputElement | null;

    if (fileInput) {
      try {
        const res = await fetch(videoData.objectUrl);
        const blob = await res.blob();
        const file = new File([blob], videoData.name || 'tiktok_video.mp4', {
          type: videoData.type || blob.type || 'video/mp4',
        });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('input', { bubbles: true }));
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(3000);
      } catch (error) {
        console.warn('[TikTokPublisher] 注入视频文件失败:', error);
      }
    }
  }

  const captionEditor = await observeInDocs(
    [
      'div.public-DraftEditor-content[contenteditable="true"]',
      'div[contenteditable="true"][role="textbox"]',
      'div[data-e2e="caption-editor"] [contenteditable="true"]',
    ],
    15000
  );

  const title = (contentData?.title || '').trim();
  const bodyText = (contentData?.description || '').trim() || stripHtml(contentData?.content || '');
  const caption = [title, bodyText].filter(Boolean).join(' ').slice(0, 2200);

  if (captionEditor && caption) {
    captionEditor.focus();
    await sleep(300);
    const dt = new DataTransfer();
    dt.setData('text/plain', caption);
    captionEditor.dispatchEvent(
      new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      })
    );
    await sleep(200);
    if (!captionEditor.textContent || captionEditor.textContent.trim().length === 0) {
      document.execCommand('insertText', false, caption);
    }
    captionEditor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  if (Boolean(contentData?.isAutoPublish)) {
    await sleep(3000);
    const postBtn = (await observeInDocs(
      ['button[data-e2e="post_video_button"]:not([disabled])'],
      8000
    )) as HTMLButtonElement | null;

    if (postBtn && !postBtn.disabled) {
      postBtn.click();
    } else {
      for (const doc of getSearchDocs()) {
        const buttons = Array.from(doc.querySelectorAll('button')) as HTMLButtonElement[];
        const matched = buttons.find((btn) => {
          const text = (btn.textContent || '').trim();
          return !btn.disabled && (text === 'Post' || text === '发布' || text === '發佈');
        });
        if (matched) {
          matched.click();
          break;
        }
      }
    }
  }
};
