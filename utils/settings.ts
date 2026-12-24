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

/** 제거 모드. 저장 계약(MAIN-3·4·6): `chrome.storage.local` 의 `removalMode` 키, 값 `"auto"` | `"manual"`. */
export type RemovalMode = 'auto' | 'manual';
export const MODE_KEY = 'removalMode';
export const MODES: { value: RemovalMode; label: string }[] = [
  { value: 'auto', label: '자동 제거' },
  { value: 'manual', label: '수동 제거' },
];

/** `"manual"` 만 수동 제거이고, 그 밖(값 없음·`"auto"`·알 수 없는 값)은 모두 자동 제거다. */
export const normalizeMode = (raw: unknown): RemovalMode => (raw === 'manual' ? 'manual' : 'auto');

export async function loadMode(): Promise<RemovalMode> {
  const res = await browser.storage.local.get(MODE_KEY);
  return normalizeMode(res[MODE_KEY]);
}

/** 제거 모드만 기록한다. 토글·카테고리(STORAGE_KEY)는 건드리지 않는다. */
export async function saveMode(mode: RemovalMode): Promise<void> {
  await browser.storage.local.set({ [MODE_KEY]: mode });
}

/** 콘텐츠 스크립트가 쓰는 전체 상태 */
export interface State extends Settings {
  mode: RemovalMode;
}

export async function loadState(): Promise<State> {
  const res = await browser.storage.local.get([STORAGE_KEY, MODE_KEY]);
  return { ...normalize(res[STORAGE_KEY]), mode: normalizeMode(res[MODE_KEY]) };
}

export async function loadSettings(): Promise<Settings> {
  watch();
  const res = await browser.storage.local.get(STORAGE_KEY);
  cache = normalize(res[STORAGE_KEY]);
  return cache;
}

/** 상태 전체를 덮어쓴다. 팝업이 들고 있는 값이 낡았을 수 있으니 UI 에서는 saveEnabled·saveCategory 를 쓴다. */
export async function saveSettings(s: Settings): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: s });
}

/**
 * 저장소의 최신 값을 읽어 한 항목만 바꿔 쓰고 나머지는 유지한다(MAIN-2: 항목 단위 저장).
 * 팝업이 둘 이상 열려 있을 때 한쪽의 변경이 다른 쪽의 낡은 상태로 덮이지 않게 한다.
 */
/*
 * 팝업이 곧 닫혀도 쓰기가 유실되지 않도록 변경 시점에 동기적으로 storage.set 을 호출한다
 * (큐·락·읽기 같은 비동기 단계를 앞에 두지 않는다). 기준 상태는 loadSettings 와
 * storage.onChanged 로 최신으로 유지되는 캐시다.
 */
let cache: Settings | null = null;
let listening = false;

/** 테스트용: 캐시와 리스너 상태를 초기화한다. */
export function resetSettingsCache() {
  cache = null;
  listening = false;
}

function watch() {
  if (listening) return;
  listening = true;
  browser.storage.onChanged?.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) cache = normalize(changes[STORAGE_KEY].newValue);
  });
}

export function update(change: (s: Settings) => Settings): Promise<Settings> {
  if (!cache) {
    // 로드 전 호출: 읽은 뒤 쓴다.
    return loadSettings().then((s) => update(() => change(s)));
  }
  const next = change(cache);
  cache = next;
  return saveSettings(next).then(() => next);
}

export const saveEnabled = (enabled: boolean): Promise<Settings> => update((s) => ({ ...s, enabled }));

export const saveCategory = (index: number, checked: boolean): Promise<Settings> =>
  update((s) => ({ ...s, categories: s.categories.map((v, i) => (i === index ? checked : v)) }));
