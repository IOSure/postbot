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

export const facebookMomentPublisher = async (data: any) => {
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
        return new File([blob], image.name || `fb_image_${index + 1}.jpg`, {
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
            resolve(new File([bytes], response?.imageName || `fb_image_${index + 1}.jpg`, { type: mimeType }));
          }
        );
      });
    } catch (error) {
      console.warn('[FacebookPublisher] 获取图片失败:', error);
      return null;
    }
  };

  const findComposerBox = (): HTMLElement | null => {
    return (
      (document.querySelector('div[role="dialog"] div[role="textbox"][contenteditable="true"]') as HTMLElement | null) ||
      (document.querySelector('div[aria-label*="What\'s on your mind"][contenteditable="true"]') as HTMLElement | null) ||
      (document.querySelector('div[aria-label*="在想些什么"][contenteditable="true"]') as HTMLElement | null)
    );
  };

  // 如果首页发帖弹窗未打开，先点击发帖触发器
  if (!findComposerBox()) {
    const trigger = await observeElement(() => {
      const buttons = Array.from(document.querySelectorAll('div[role="button"], span')) as HTMLElement[];
      return (
        buttons.find((el) => {
          const text = (el.textContent || '').trim();
          return (
            text.includes("What's on your mind") ||
            text.includes('在想些什么') ||
            text.includes('分享新鲜事') ||
            text.includes('Create a post')
          );
        }) || null
      );
    }, 10000);

    if (trigger) {
      trigger.click();
      await sleep(1000);
    }
  }

  const editor = await observeElement(findComposerBox, 12000);
  if (!editor) {
    console.warn('[FacebookPublisher] 未找到 Facebook 发帖输入框（请确认已登录 Facebook）');
    return;
  }

  const title = (contentData?.title || '').trim();
  const bodyText = (contentData?.description || '').trim() || stripHtml(contentData?.content || '');
  const composedText = [title, bodyText].filter(Boolean).join('\n\n');

  if (composedText) {
    editor.focus();
    await sleep(300);
    const dt = new DataTransfer();
    dt.setData('text/plain', composedText);
    editor.dispatchEvent(
      new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      })
    );
    await sleep(200);
    if (!editor.textContent || editor.textContent.trim().length === 0) {
      document.execCommand('insertText', false, composedText);
    }
    editor.dispatchEvent(new Event('input', { bubbles: true }));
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
        (document.querySelector('div[role="dialog"] input[type="file"][accept*="image"]') as HTMLElement | null) ||
        (document.querySelector('input[type="file"][accept*="image"]') as HTMLElement | null),
      5000
    )) as HTMLInputElement | null;

    if (fileInput) {
      const dt = new DataTransfer();
      for (let i = 0; i < rawImages.length; i++) {
        const file = await fetchImageFile(rawImages[i], i);
        if (file) {
          dt.items.add(file);
        }
      }
      if (dt.files.length > 0) {
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(1500);
      }
    }
  }

  if (Boolean(contentData?.isAutoPublish)) {
    await sleep(1500);
    const postBtn = await observeElement(() => {
      const dialog = document.querySelector('div[role="dialog"]');
      if (!dialog) return null;
      const candidates = Array.from(dialog.querySelectorAll('div[role="button"], button')) as HTMLElement[];
      return (
        candidates.find((btn) => {
          const label = (btn.getAttribute('aria-label') || btn.textContent || '').trim();
          const isDisabled = btn.getAttribute('aria-disabled') === 'true' || (btn as HTMLButtonElement).disabled;
          return !isDisabled && (label === 'Post' || label === '发布' || label === '發佈');
        }) || null
      );
    }, 6000);
    if (postBtn) {
      postBtn.click();
    }
  }
};
