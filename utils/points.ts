import { browser } from 'wxt/browser';

export type BlockKind = 'text' | 'image';

export function reportBlocked(kind: BlockKind, count: number): void {
  if (!Number.isSafeInteger(count) || count < 1) return;
  for (let remaining = count; remaining > 0; remaining -= 10000) {
    const batch = Math.min(remaining, 10000);
    void browser.runtime.sendMessage({ type: 'XMAS_ADD_BLOCKS', [kind]: batch }).catch(() => {});
  }
}
