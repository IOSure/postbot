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

export const linkedinArticlePublisher = async (data: any) => {
  const contentData = data?.data || {};

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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

  const fetchImageFile = async (image: any): Promise<File | null> => {
    try {
      if (image?.objectUrl) {
        const res = await fetch(image.objectUrl);
        const blob = await res.blob();
        return new File([blob], image.name || 'cover.jpg', {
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
            resolve(new File([bytes], response?.imageName || 'cover.jpg', { type: mimeType }));
          }
        );
      });
    } catch (error) {
      console.warn('[LinkedInArticlePublisher] 获取封面失败:', error);
      return null;
    }
  };

  // LinkedIn 文章编辑器有时会先弹出「选择以个人/公司身份发文」模态框，尽量放行默认项
  const titleEl = await observeElement(
    [
      'textarea.article-editor-headline__textarea',
      'textarea[placeholder*="Title" i]',
      'textarea[placeholder*="标题"]',
      '[data-test-article-headline] textarea',
      'h1[contenteditable="true"]',
    ],
    15000
  );

  const titleText = (contentData?.title || '').trim();
  if (titleEl && titleText) {
    if (titleEl.tagName === 'TEXTAREA' || titleEl.tagName === 'INPUT') {
      const inputEl = titleEl as HTMLTextAreaElement;
      inputEl.focus();
      inputEl.value = titleText;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      titleEl.focus();
      titleEl.textContent = titleText;
      titleEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  const editorEl = await observeElement(
    [
      '.article-editor-content .ProseMirror[contenteditable="true"]',
      '.ProseMirror[contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
    ],
    15000
  );

  const htmlContent = contentData?.content || '';
  if (editorEl && htmlContent) {
    editorEl.focus();
    await sleep(300);
    const dt = new DataTransfer();
    dt.setData('text/html', htmlContent);
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    dt.setData('text/plain', (tempDiv.textContent || '').trim());
    editorEl.dispatchEvent(
      new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      })
    );
    await sleep(200);
    if (!editorEl.textContent || editorEl.textContent.trim().length === 0) {
      editorEl.innerHTML = htmlContent;
    }
    editorEl.dispatchEvent(new Event('input', { bubbles: true }));
    editorEl.dispatchEvent(new Event('change', { bubbles: true }));
  }

  if (Array.isArray(contentData?.cover) && contentData.cover.length > 0) {
    const coverInput = (await observeElement(
      ['input.article-editor-cover-image__file-input', 'input[type="file"][accept*="image"]'],
      4000
    )) as HTMLInputElement | null;
    if (coverInput) {
      const coverFile = await fetchImageFile(contentData.cover[0]);
      if (coverFile) {
        const dt = new DataTransfer();
        dt.items.add(coverFile);
        coverInput.files = dt.files;
        coverInput.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(1500);
      }
    }
  }

  if (Boolean(contentData?.isAutoPublish)) {
    await sleep(1500);
    const buttons = Array.from(document.querySelectorAll('button')) as HTMLButtonElement[];
    const nextOrPublish = buttons.find((btn) => {
      const text = (btn.textContent || '').trim();
      return !btn.disabled && (text === 'Next' || text === 'Publish' || text === '下一步' || text === '发布');
    });
    if (nextOrPublish) {
      nextOrPublish.click();
    }
  }
};
