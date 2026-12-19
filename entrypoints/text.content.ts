import { browser } from 'wxt/browser';
import { observe, processTree } from '@/utils/replace';
import { STORAGE_KEY, loadSettings, normalize } from '@/utils/settings';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  async main() {
    const settings = await loadSettings();
    // 방금 저장한 설정이 로드 직후 반영되는 경우를 위해 최신 값을 따라간다(복원은 하지 않음).
    browser.storage.onChanged.addListener((c, area) => {
      if (area === 'local' && c[STORAGE_KEY]) Object.assign(settings, normalize(c[STORAGE_KEY].newValue));
    });
    if (!settings.enabled) return;
    const start = () => processTree(document, settings);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
    observe(settings);
  },
});
