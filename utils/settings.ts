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

/** 저장값을 검증해 기본값으로 보정한다. 없거나 잘못된 항목은 기본값(ON/체크)으로 본다. */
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

/** 상태 전체를 덮어쓴다. 팝업이 들고 있는 값이 낡았을 수 있으니 UI 에서는 saveEnabled·saveCategory 를 쓴다. */
export async function saveSettings(s: Settings): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: s });
}

/**
 * 저장소의 최신 값을 읽어 한 항목만 바꿔 쓰고 나머지는 유지한다(MAIN-2: 항목 단위 저장).
 * 팝업이 둘 이상 열려 있을 때 한쪽의 변경이 다른 쪽의 낡은 상태로 덮이지 않게 한다.
 */
let queue: Promise<unknown> = Promise.resolve();

async function updateOnce(change: (s: Settings) => Settings): Promise<Settings> {
  const next = change(await loadSettings());
  await saveSettings(next);
  return next;
}

/** 같은 컨텍스트의 호출은 큐로 직렬화하고, 팝업 간에는 Web Locks 로 직렬화한다. */
function update(change: (s: Settings) => Settings): Promise<Settings> {
  const run = async (): Promise<Settings> => {
    const locks = (globalThis as { navigator?: { locks?: LockManager } }).navigator?.locks;
    return locks
      ? await locks.request('xmasOffSettingsUpdate', () => updateOnce(change))
      : await updateOnce(change);
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}

export const saveEnabled = (enabled: boolean): Promise<Settings> => update((s) => ({ ...s, enabled }));

export const saveCategory = (index: number, checked: boolean): Promise<Settings> =>
  update((s) => ({ ...s, categories: s.categories.map((v, i) => (i === index ? checked : v)) }));
