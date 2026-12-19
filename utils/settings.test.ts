import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  defaultSettings,
  normalizeSettings,
  statusText,
  loadSettings,
  saveSettings,
  updateSettings,
  STATUS_ON_TEXT,
  STORAGE_KEY,
} from './settings';

const store: Record<string, unknown> = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async (k: string) => (k in store ? { [k]: store[k] } : {}),
        set: async (o: Record<string, unknown>) => void Object.assign(store, o),
      },
    },
  });
});

describe('settings', () => {
  it('최초 상태는 ON, 모두 체크', async () => {
    expect(await loadSettings()).toEqual(defaultSettings());
    expect(Object.values(defaultSettings().categories)).toEqual([true, true, true, true]);
  });
  it('상태 문구는 ON일 때만', () => {
    expect(statusText({ ...defaultSettings(), enabled: true })).toBe(STATUS_ON_TEXT);
    expect(statusText({ ...defaultSettings(), enabled: false })).toBe('');
  });
  it('저장 후 복원', async () => {
    const s = defaultSettings();
    s.enabled = false;
    s.categories.carol = false;
    await saveSettings(s);
    expect(store[STORAGE_KEY]).toBeDefined();
    expect(await loadSettings()).toEqual(s);
  });
  it('updateSettings 는 다른 항목의 저장값을 유지한다', async () => {
    await updateSettings((c) => ({ ...c, categories: { ...c.categories, couple: false } }));
    await updateSettings((c) => ({ ...c, enabled: false }));
    const s = await loadSettings();
    expect(s.enabled).toBe(false);
    expect(s.categories).toEqual({ ...defaultSettings().categories, couple: false });
  });
  it('잘못된 값은 기본값으로', () => {
    expect(normalizeSettings({ enabled: 'x', categories: { carol: 1 } })).toEqual(defaultSettings());
  });
});
