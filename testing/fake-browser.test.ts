import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

// 단위 테스트에서 browser API 를 가짜로 쓰는 방법의 기준 예시다. 테스트 사이에 상태가 새지 않게 매번 초기화한다.
describe('테스트 환경', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('chrome.storage 가짜가 저장하고 읽는다', async () => {
    await browser.storage.local.set({ ping: 1 });
    expect((await browser.storage.local.get('ping')).ping).toBe(1);
  });

  it('reset 하면 저장된 값이 사라진다', async () => {
    expect(await browser.storage.local.get('ping')).toEqual({});
  });
});
