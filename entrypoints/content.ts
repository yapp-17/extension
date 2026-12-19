import { browser } from 'wxt/browser';
import { processTree } from '../utils/images';
import { loadSettings } from '../utils/settings';

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: false,
  async main() {
    const settings = await loadSettings();
    if (!settings.enabled) return;
    const url = browser.runtime.getURL('/placeholder.svg' as never);
    processTree(document, settings, url);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => {
            if (n instanceof Element) processTree(n, settings, url);
          });
        } else if (m.target instanceof HTMLImageElement) {
          processTree(m.target, settings, url);
        } else if (m.target instanceof Element) {
          // <source> 속성 변경 등: 부모 picture 재검사
          const p = m.target.closest('picture');
          if (p) processTree(p, settings, url);
        }
      }
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['src', 'srcset', 'alt', 'title'],
    });
  },
});
