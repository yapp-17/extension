import { matchCategories, KEYWORDS as LIST } from './images';
import { CATEGORIES, type Settings } from './settings';

type Category = (typeof CATEGORIES)[number];

/** 텍스트·이미지 공통 키워드(단일 출처: images.ts). */
export const KEYWORDS: Record<Category, string[]> = Object.fromEntries(
  CATEGORIES.map((c, i) => [c, LIST[i]]),
) as Record<Category, string[]>;

/** 체크된 카테고리의 키워드가 하나라도 있으면 true. 토글 OFF 면 항상 false. */
export function shouldReplace(text: string, settings: Settings): boolean {
  if (!settings.enabled) return false;
  return matchCategories(text).some((i) => settings.categories[i]);
}
