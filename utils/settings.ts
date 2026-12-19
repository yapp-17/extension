export const CATEGORIES = ['크리스마스', '커플 콘텐츠', '캐럴', '크리스마스 광고'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Settings {
  enabled: boolean;
  categories: Record<Category, boolean>;
}

const ENABLED_KEY = 'enabled';
const categoryKey = (c: Category) => `category:${c}`;

function allTrue(): Record<Category, boolean> {
  return Object.fromEntries(CATEGORIES.map((c) => [c, true])) as Record<Category, boolean>;
}

export const DEFAULT_SETTINGS: Settings = { enabled: true, categories: allTrue() };

/** 저장값이 없거나 일부 없으면 없는 항목은 기본값(ON/체크)으로 본다. */
export async function loadSettings(): Promise<Settings> {
  const keys = [ENABLED_KEY, ...CATEGORIES.map(categoryKey)];
  const stored = await browser.storage.local.get(keys);
  const pick = (k: string) => (typeof stored[k] === 'boolean' ? (stored[k] as boolean) : true);
  const categories = allTrue();
  for (const c of CATEGORIES) categories[c] = pick(categoryKey(c));
  return { enabled: pick(ENABLED_KEY), categories };
}

/** 항목 하나만 기록하고 나머지 저장 상태는 건드리지 않는다. */
export async function saveEnabled(value: boolean): Promise<void> {
  await browser.storage.local.set({ [ENABLED_KEY]: value });
}

export async function saveCategory(category: Category, value: boolean): Promise<void> {
  await browser.storage.local.set({ [categoryKey(category)]: value });
}
