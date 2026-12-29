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

export const instagramVideoPublisher = async (data: any) => {
  const contentData = data?.data || {};

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const stripHtml = (html: string): string => {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    return (div.textContent || div.innerText || '').trim();
  };

  const observeElement = (
    finder: () => HTMLElement | null,
    timeout = 15000
  ): Promise<HTMLElement | null> => {
    return new Promise((resolve) => {
      const existing = finder();
      if (existing) {
        resolve(existing);
        return;
      }
      const observer = new MutationObserver(() => {
        const found = finder();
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
        resolve(finder());
      }, timeout);
    });
  };

  const clickDialogButtonByText = async (labels: string[], timeout = 6000): Promise<boolean> => {
    const btn = await observeElement(() => {
      const dialog = document.querySelector('div[role="dialog"]') || document;
      const nodes = Array.from(dialog.querySelectorAll('div[role="button"], button')) as HTMLElement[];
      return (
        nodes.find((node) => {
          const text = (node.textContent || '').trim();
          return labels.includes(text);
        }) || null
      );
    }, timeout);
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  };

  const createBtn = await observeElement(() => {
    const svg =
      document.querySelector('svg[aria-label="New post"]') ||
      document.querySelector('svg[aria-label="新帖子"]') ||
      document.querySelector('svg[aria-label="新贴文"]');
    if (svg) {
      return (svg.closest('a, div[role="button"], button') as HTMLElement | null) || (svg as unknown as HTMLElement);
    }
    const navLinks = Array.from(document.querySelectorAll('a, div[role="button"], span')) as HTMLElement[];
    return (
      navLinks.find((el) => {
        const text = (el.textContent || '').trim();
        return text === 'Create' || text === '创建' || text === '建立';
      }) || null
    );
  }, 12000);

  if (createBtn) {
    createBtn.click();
    await sleep(800);
    await clickDialogButtonByText(['Post', '帖子', '贴文'], 2000);
    await sleep(600);
  }

  const videoData = contentData?.videoData;
  if (videoData?.objectUrl) {
    const fileInput = (await observeElement(
      () =>
        (document.querySelector('div[role="dialog"] input[type="file"]') as HTMLElement | null) ||
        (document.querySelector('form input[type="file"]') as HTMLElement | null),
      12000
    )) as HTMLInputElement | null;

    if (fileInput) {
      try {
        const response = await fetch(videoData.objectUrl);
        const blob = await response.blob();
        const file = new File([blob], videoData.name || 'video.mp4', {
          type: videoData.type || blob.type || 'video/mp4',
        });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(2000);
        // Reels 提示弹窗可能出现 OK / 确定
        await clickDialogButtonByText(['OK', '确定', '好'], 2500);
        await sleep(800);
        await clickDialogButtonByText(['Next', '下一步', '继续'], 6000);
        await sleep(1200);
        await clickDialogButtonByText(['Next', '下一步', '继续'], 6000);
        await sleep(1200);
      } catch (error) {
        console.warn('[InstagramVideoPublisher] 注入视频文件失败:', error);
      }
    }
  }

  const captionEditor = await observeElement(
    () =>
      (document.querySelector('div[aria-label*="Write a caption"][contenteditable="true"]') as HTMLElement | null) ||
      (document.querySelector('div[aria-label*="添加说明"][contenteditable="true"]') as HTMLElement | null) ||
      (document.querySelector('div[role="dialog"] div[role="textbox"][contenteditable="true"]') as HTMLElement | null),
    10000
  );

  const title = (contentData?.title || '').trim();
  const bodyText = (contentData?.description || '').trim() || stripHtml(contentData?.content || '');
  const caption = [title, bodyText].filter(Boolean).join('\n\n').slice(0, 2200);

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
    await sleep(2000);
    await clickDialogButtonByText(['Share', '分享', '发布'], 6000);
  }
};
