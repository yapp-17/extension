import { browser } from 'wxt/browser';

import { Engine } from '@/utils/engine';
import { SNOWBALLS } from '@/utils/marks';
import { MODE_KEY, STORAGE_KEY, loadState } from '@/utils/settings';

/**
 * 모든 사이트의 최상위 프레임에서 설정(토글·카테고리·제거 모드)에 따라 페이지를 맞춘다.
 * 팝업에서 설정을 바꾸면 storage 변경 이벤트로 열린 탭(백그라운드 포함)에 새로고침 없이 반영한다(MAIN-5).
 */
export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: false,
  runAt: 'document_start',
  async main() {
    const url = (p: string) => browser.runtime.getURL(p as never);
    const engine = new Engine({ placeholder: url('/placeholder.svg'), snowballs: SNOWBALLS.map(url) });
    engine.start(await loadState());

    // 연달아 바뀌어도 마지막 저장값으로 맞춘다(읽기 순서가 뒤바뀌어도 최신 요청만 반영).
    let seq = 0;
    browser.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local' || !(STORAGE_KEY in changes || MODE_KEY in changes)) return;
      const mine = ++seq;
      const state = await loadState();
      if (mine === seq) engine.update(state);
    });
  },
});
