import { browser } from 'wxt/browser';

import { Engine } from '@/utils/engine';
import { SNOWBALLS } from '@/utils/marks';
import { MODE_KEY, STORAGE_KEY, loadState } from '@/utils/settings';
import { reportBlocked } from '@/utils/points';

/**
 * 모든 사이트의 최상위 프레임에서 설정(토글·카테고리·제거 모드)에 따라 페이지를 맞춘다.
 * 설정 상태와 함께 실제 차단 카운터를 background에 기록한다.
 */
export default defineContentScript({
  matches: ['<all_urls>'],
  excludeMatches: ['https://landing-page-ten-steel-60.vercel.app/*'],
  allFrames: false,
  runAt: 'document_start',
  async main() {
    const url = (p: string) => browser.runtime.getURL(p as never);
    const engine = new Engine({
      placeholder: url('/placeholder.svg'),
      snowballs: SNOWBALLS.map(url),
      onBlocked: reportBlocked,
    });
    engine.start(await loadState());

    let seq = 0;
    browser.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local' || !(STORAGE_KEY in changes || MODE_KEY in changes)) return;
      const mine = ++seq;
      const state = await loadState();
      if (mine === seq) engine.update(state);
    });
  },
});
