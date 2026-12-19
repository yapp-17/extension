import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

import { defaultSettings, loadSettings, normalize, saveSettings, statusText } from './settings';

describe('settings', () => {
  beforeEach(() => fakeBrowser.reset());

  it('최초에는 토글 ON, 체크박스 4개 모두 체크', async () => {
    const s = await loadSettings();
    expect(s.enabled).toBe(true);
    expect(s.categories).toEqual([true, true, true, true]);
  });

  it('저장한 상태가 복원된다', async () => {
    await saveSettings({ enabled: false, categories: [true, true, false, true] });
    expect(await loadSettings()).toEqual({ enabled: false, categories: [true, true, false, true] });
  });

  it('잘못된 저장값은 기본값으로 보정', () => {
    expect(normalize('x')).toEqual(defaultSettings());
    expect(normalize({ enabled: 1, categories: [false] }).categories).toEqual([false, true, true, true]);
  });

  it('상태 문구는 ON일 때만', () => {
    expect(statusText({ ...defaultSettings(), enabled: true })).toBe('평범한 12월을 보호하고 있습니다.');
    expect(statusText({ ...defaultSettings(), enabled: false })).toBe('');
  });
});
