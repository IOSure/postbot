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

export const xMomentPublisher = async (data: any) => {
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
        return new File([blob], image.name || `image_${index + 1}.jpg`, {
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
            const fileName = response?.imageName || `x_image_${index + 1}.jpg`;
            resolve(new File([bytes], fileName, { type: mimeType }));
          }
        );
      });
    } catch (error) {
      console.warn('[XPublisher] 获取图片失败:', error);
      return null;
    }
  };

  const editor = await observeElement([
    '[data-testid="tweetTextarea_0"] [contenteditable="true"]',
    'div[data-testid="tweetTextarea_0"]',
    'div[role="textbox"][contenteditable="true"]',
  ]);

  if (!editor) {
    console.warn('[XPublisher] 未找到 X 发帖输入框（请确认已登录 X 账号）');
    return;
  }

  const title = (contentData?.title || '').trim();
  const bodyText = (contentData?.description || '').trim() || stripHtml(contentData?.content || '');
  const composedText = [title, bodyText].filter(Boolean).join('\n\n').slice(0, 25000);

  if (composedText) {
    editor.focus();
    await sleep(300);
    const dt = new DataTransfer();
    dt.setData('text/plain', composedText);
    const pasteEvt = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });
    editor.dispatchEvent(pasteEvt);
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
      ['input[data-testid="fileInput"]', 'input[type="file"][accept*="image"]'],
      5000
    )) as HTMLInputElement | null;

    if (fileInput) {
      const dt = new DataTransfer();
      // X 单条帖子最多 4 张图片
      const candidates = rawImages.slice(0, 4);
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
      }
    }
  }

  if (Boolean(contentData?.isAutoPublish)) {
    await sleep(1500);
    const submitBtn = (await observeElement(
      [
        'button[data-testid="tweetButton"]:not([disabled])',
        'button[data-testid="tweetButtonInline"]:not([disabled])',
      ],
      6000
    )) as HTMLButtonElement | null;
    if (submitBtn && !submitBtn.disabled) {
      submitBtn.click();
    }
  }
};
