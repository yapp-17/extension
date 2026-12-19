import { browser } from 'wxt/browser';

export const CATEGORIES = ['크리스마스', '커플 콘텐츠', '캐럴', '크리스마스 광고'] as const;

export interface Settings {
  enabled: boolean;
  /** CATEGORIES 와 같은 순서의 체크 상태 */
  categories: boolean[];
}

export const STORAGE_KEY = 'xmasOffSettings';

export const defaultSettings = (): Settings => ({
  enabled: true,
  categories: CATEGORIES.map(() => true),
});

/** 저장값을 검증해 기본값으로 보정한다. */
export function normalize(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Settings>;
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : d.enabled,
    categories: d.categories.map((v, i) =>
      Array.isArray(r.categories) && typeof r.categories[i] === 'boolean' ? r.categories[i] : v,
    ),
  };
}

export const statusText = (s: Settings) => (s.enabled ? '평범한 12월을 보호하고 있습니다.' : '');

export async function loadSettings(): Promise<Settings> {
  const res = await browser.storage.local.get(STORAGE_KEY);
  return normalize(res[STORAGE_KEY]);
}

export async function saveSettings(s: Settings): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: s });
}
