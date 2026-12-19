import { browser } from 'wxt/browser';

const allowedOrigins = new Set([
  'https://solo-hunter-kr.basicarmadillo8.chatgpt.site',
  'http://localhost:3000',
]);

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: false,
  runAt: 'document_idle',
  main() {
    const origin = location.origin;
    if (!allowedOrigins.has(origin)) return;

    let requestId: number | null = null;
    let active = false;
    const isNotebook = () => Boolean(document.querySelector('[data-xmas-site] [data-xmas-notebook]'));

    async function respond() {
      if (!active || requestId === null) return;
      try {
        const record = await browser.runtime.sendMessage({ type: 'XMAS_READ_STATS' });
        if (Number.isSafeInteger(record?.totalBlocked)) {
          window.postMessage({ type: 'XMAS_EXTENSION_STATS', requestId, ...record }, origin);
        }
      } catch {
        // The page shows its extension-connection prompt if no response arrives.
      }
    }

    function activate() {
      if (active || !isNotebook()) return;
      active = true;
      void browser.storage.local.set({ notebookOrigin: origin });
      void respond();
    }

    const observer = new MutationObserver(activate);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    activate();

    window.addEventListener('message', (event: MessageEvent) => {
      if (event.source !== window || event.origin !== origin || !Number.isSafeInteger(event.data?.requestId)) return;
      if (event.data.type === 'XMAS_EXTENSION_STATS_REQUEST') {
        requestId = event.data.requestId;
        void respond();
        return;
      }
      if (event.data.type === 'XMAS_EXTENSION_REGISTER_REQUEST' && active) {
        browser.runtime.sendMessage({ type: 'XMAS_REGISTER_USER', nickname: event.data.nickname })
          .then((result) => {
            window.postMessage({
              type: 'XMAS_EXTENSION_REGISTER_RESULT',
              requestId: event.data.requestId,
              ok: Boolean(result?.ok),
              nickname: result?.nickname,
              error: result?.error,
            }, origin);
            if (result?.ok) void respond();
          })
          .catch(() => window.postMessage({
            type: 'XMAS_EXTENSION_REGISTER_RESULT', requestId: event.data.requestId, ok: false,
          }, origin));
      }
    });

    browser.storage.onChanged.addListener((changes) => {
      if (changes.totalBlocked || changes.textBlocked || changes.imageBlocked || changes.sentText || changes.sentImage || changes.token) {
        void respond();
      }
    });
  },
});
