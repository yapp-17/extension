import { browser } from 'wxt/browser';
import { applySettings, observe, processTree } from '@/utils/replace';
import { loadSettings, normalize, STORAGE_KEY, type Settings } from '@/utils/settings';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  allFrames: false,
  async main() {
    let settings: Settings = await loadSettings();
    const start = () => processTree(document, settings);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
    observe(() => settings);
    // 팝업이 저장소를 바꾸면 새로고침 없이 복원·재대체한다.
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes[STORAGE_KEY]) return;
      settings = normalize(changes[STORAGE_KEY].newValue);
      if (document.readyState !== 'loading') applySettings(settings);
    });
  },
});
