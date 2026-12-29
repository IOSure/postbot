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

export const instagramMomentPublisher = async (data: any) => {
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

  const base64ToUint8Array = (base64: string): Uint8Array => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };

  const fetchImageFile = async (image: any, index: number): Promise<File | null> => {
    try {
      if (image?.objectUrl) {
        const res = await fetch(image.objectUrl);
        const blob = await res.blob();
        return new File([blob], image.name || `ig_image_${index + 1}.jpg`, {
          type: image.type || blob.type || 'image/jpeg',
        });
      }
      const imageUrl = typeof image === 'string' ? image : image?.url || image?.src;
      if (!imageUrl) return null;

      return await new Promise<File | null>((resolve) => {
        chrome.runtime.sendMessage(
          { type: 'request', action: 'fetchImage', data: { imageUrl } },
          (response: any) => {
            const base64data = response?.base64data;
            if (!base64data || typeof base64data !== 'string' || !base64data.includes(',')) {
              resolve(null);
              return;
            }
            const [header, body] = base64data.split(',');
            const mimeType = header.replace('data:', '').split(';')[0] || 'image/jpeg';
            const bytes = base64ToUint8Array(body);
            resolve(new File([bytes], response?.imageName || `ig_image_${index + 1}.jpg`, { type: mimeType }));
          }
        );
      });
    } catch (error) {
      console.warn('[InstagramMomentPublisher] 获取图片失败:', error);
      return null;
    }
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

  // 点击左侧栏「Create / 创建」打开新建帖子弹窗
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
    // 若弹出子菜单（Post / 帖子），点选 Post
    await clickDialogButtonByText(['Post', '帖子', '贴文'], 2000);
    await sleep(600);
  }

  const rawImages: any[] = [];
  if (Array.isArray(contentData?.cover)) {
    rawImages.push(...contentData.cover);
  }
  const extraImages =
    Array.isArray(contentData?.images) && contentData.images.length > 0
      ? contentData.images
      : Array.isArray(contentData?.contentImages)
      ? contentData.contentImages
      : [];
  rawImages.push(...extraImages);

  if (rawImages.length > 0) {
    const fileInput = (await observeElement(
      () =>
        (document.querySelector('div[role="dialog"] input[type="file"]') as HTMLElement | null) ||
        (document.querySelector('form input[type="file"]') as HTMLElement | null),
      10000
    )) as HTMLInputElement | null;

    if (fileInput) {
      const dt = new DataTransfer();
      const candidates = rawImages.slice(0, 10);
      for (let i = 0; i < candidates.length; i++) {
        const file = await fetchImageFile(candidates[i], i);
        if (file) {
          dt.items.add(file);
        }
      }
      if (dt.files.length > 0) {
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(1500);
        // 依次跳过裁剪页与滤镜页（2 次 Next / 下一步）
        await clickDialogButtonByText(['Next', '下一步', '继续'], 5000);
        await sleep(1000);
        await clickDialogButtonByText(['Next', '下一步', '继续'], 5000);
        await sleep(1000);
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
    await sleep(1500);
    await clickDialogButtonByText(['Share', '分享', '发布'], 6000);
  }
};
