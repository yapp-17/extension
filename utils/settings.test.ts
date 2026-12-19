import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { DEFAULT_SETTINGS, loadSettings, saveCategory, saveEnabled } from './settings';

describe('settings', () => {
  beforeEach(() => fakeBrowser.reset());

  it('저장값이 없으면 기본값', async () => {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('토글 저장이 복원된다', async () => {
    await saveEnabled(false);
    const s = await loadSettings();
    expect(s.enabled).toBe(false);
    expect(Object.values(s.categories).every(Boolean)).toBe(true);
  });

  it('카테고리 하나만 바뀌고 나머지는 유지된다', async () => {
    await saveCategory('커플 콘텐츠', false);
    const s = await loadSettings();
    expect(s.enabled).toBe(true);
    expect(s.categories).toEqual({ ...DEFAULT_SETTINGS.categories, '커플 콘텐츠': false });
  });

  it('해제 후 재체크가 유지된다', async () => {
    await saveCategory('캐럴', false);
    await saveCategory('캐럴', true);
    expect((await loadSettings()).categories['캐럴']).toBe(true);
  });

  it('일부 항목만 저장돼 있어도 나머지는 기본값', async () => {
    await browser.storage.local.set({ enabled: false });
    expect((await loadSettings()).categories['크리스마스']).toBe(true);
  });
});
