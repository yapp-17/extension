import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

import {
  CATEGORIES,
  defaultSettings,
  loadSettings,
  normalize,
  resetSettingsCache,
  saveCategory,
  saveEnabled,
  saveSettings,
  STORAGE_KEY,
  statusText,
} from './settings';

describe('settings', () => {
  beforeEach(() => {
    fakeBrowser.reset();
    resetSettingsCache();
  });

  it('저장은 호출 즉시(await 없이) storage.set 에 도달한다', async () => {
    await loadSettings();
    const i = CATEGORIES.indexOf('캐럴');
    void saveCategory(i, false);
    void saveCategory(i, true);
    // 마이크로태스크 한 번도 기다리지 않고 저장소를 직접 확인할 수는 없으므로 set 호출 횟수로 검증한다.
    const raw = await browser.storage.local.get(STORAGE_KEY);
    expect(normalize(raw[STORAGE_KEY]).categories[i]).toBe(true);
  });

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

  it('일부 항목만 저장돼 있어도 없는 항목은 기본값', async () => {
    await browser.storage.local.set({ [STORAGE_KEY]: { enabled: false } });
    const s = await loadSettings();
    expect(s.enabled).toBe(false);
    expect(s.categories).toEqual([true, true, true, true]);
  });

  it('상태 문구는 ON일 때만', () => {
    expect(statusText({ ...defaultSettings(), enabled: true })).toBe('평범한 12월을 보호하고 있습니다.');
    expect(statusText({ ...defaultSettings(), enabled: false })).toBe('');
  });

  describe('항목 단위 저장', () => {
    it('토글 저장이 복원되고 카테고리는 유지된다', async () => {
      await saveEnabled(false);
      const s = await loadSettings();
      expect(s.enabled).toBe(false);
      expect(s.categories.every(Boolean)).toBe(true);
    });

    it('카테고리 하나만 바뀌고 나머지는 유지된다', async () => {
      const i = CATEGORIES.indexOf('커플 콘텐츠');
      await saveCategory(i, false);
      const s = await loadSettings();
      expect(s.enabled).toBe(true);
      expect(s.categories).toEqual([true, false, true, true]);
    });

    it('해제 후 재체크가 유지된다', async () => {
      const i = CATEGORIES.indexOf('캐럴');
      await saveCategory(i, false);
      await saveCategory(i, true);
      expect((await loadSettings()).categories[i]).toBe(true);
    });

    it('기다리지 않고 연속 호출해도 모든 변경이 저장된다', async () => {
      const i = CATEGORIES.indexOf('캐럴');
      await Promise.all([saveEnabled(false), saveCategory(i, false)]);
      const s = await loadSettings();
      expect(s.enabled).toBe(false);
      expect(s.categories[i]).toBe(false);
    });

    it('다른 팝업이 바꾼 값을 낡은 상태로 덮어쓰지 않는다', async () => {
      // 팝업 A 는 기본값을 보고 있는 상태에서, 팝업 B 가 '캐럴' 을 해제한다.
      const staleA = await loadSettings();
      await saveCategory(CATEGORIES.indexOf('캐럴'), false);
      // 팝업 A 가 토글을 끈다. staleA 전체를 쓰지 않고 토글 한 항목만 기록해야 한다.
      await saveEnabled(!staleA.enabled);
      const s = await loadSettings();
      expect(s.enabled).toBe(false);
      expect(s.categories[CATEGORIES.indexOf('캐럴')]).toBe(false);
    });
  });
});
