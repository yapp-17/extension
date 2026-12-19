import { observe, processTree } from '@/utils/replace';
import { loadSettings } from '@/utils/settings';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  async main() {
    const settings = await loadSettings();
    if (!settings.enabled) return;
    const start = () => processTree(document, settings);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
    observe(settings);
  },
});
