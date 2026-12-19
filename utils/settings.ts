export const CATEGORIES = [
  { id: 'christmas', label: '크리스마스' },
  { id: 'couple', label: '커플 콘텐츠' },
  { id: 'carol', label: '캐럴' },
  { id: 'ad', label: '크리스마스 광고' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export interface Settings {
  enabled: boolean;
  categories: Record<CategoryId, boolean>;
}

export const STORAGE_KEY = 'settings';

export const STATUS_ON_TEXT = '평범한 12월을 보호하고 있습니다.';

export function defaultSettings(): Settings {
  return {
    enabled: true,
    categories: { christmas: true, couple: true, carol: true, ad: true },
  };
}

export function normalizeSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Settings>;
  if (typeof r.enabled === 'boolean') base.enabled = r.enabled;
  if (r.categories && typeof r.categories === 'object') {
    for (const { id } of CATEGORIES) {
      const v = (r.categories as Record<string, unknown>)[id];
      if (typeof v === 'boolean') base.categories[id] = v;
    }
  }
  return base;
}

export function statusText(s: Settings): string {
  return s.enabled ? STATUS_ON_TEXT : '';
}

export async function loadSettings(): Promise<Settings> {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeSettings(res[STORAGE_KEY]);
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: s });
}

/** 저장소의 최신 값을 읽어 한 항목만 바꿔 저장한다(다른 팝업이 바꾼 값을 덮어쓰지 않음). */
export async function updateSettings(patch: (current: Settings) => Settings): Promise<Settings> {
  const next = patch(await loadSettings());
  await saveSettings(next);
  return next;
}
