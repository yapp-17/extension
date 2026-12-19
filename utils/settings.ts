export const CATEGORIES = ['크리스마스', '커플 콘텐츠', '캐럴', '크리스마스 광고'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Settings {
  enabled: boolean;
  categories: Record<Category, boolean>;
}

/** MAIN-2 가 저장하는 chrome.storage.local 키. */
export const SETTINGS_KEY = 'settings';

export function defaultSettings(): Settings {
  const categories = {} as Record<Category, boolean>;
  for (const c of CATEGORIES) categories[c] = true;
  return { enabled: true, categories };
}

/** 저장값이 없거나 일부 항목이 없으면 기본값(토글 ON, 카테고리 체크)으로 채운다. */
export function normalizeSettings(raw: unknown): Settings {
  const s = defaultSettings();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as { enabled?: unknown; categories?: unknown };
  if (typeof r.enabled === 'boolean') s.enabled = r.enabled;
  if (r.categories && typeof r.categories === 'object') {
    const c = r.categories as Record<string, unknown>;
    for (const name of CATEGORIES) {
      const v = c[name];
      if (typeof v === 'boolean') s.categories[name] = v;
    }
  }
  return s;
}

export async function loadSettings(): Promise<Settings> {
  const got = await browser.storage.local.get(SETTINGS_KEY);
  return normalizeSettings(got[SETTINGS_KEY]);
}
