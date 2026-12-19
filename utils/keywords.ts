import { CATEGORIES, type Settings } from './settings';

type Category = (typeof CATEGORIES)[number];

/** 최소 보장 키워드. 대소문자 무시 부분 문자열 일치. */
export const KEYWORDS: Record<Category, string[]> = {
  '크리스마스': ['크리스마스', '성탄', '산타', 'christmas', 'xmas', 'santa'],
  '커플 콘텐츠': ['커플', '솔로 탈출', '데이트 코스', '연인', 'couple'],
  '캐럴': ['캐럴', 'carol', '징글벨', 'jingle bells'],
  '크리스마스 광고': ['크리스마스 세일', '크리스마스 특가', '연말 특가', 'christmas sale'],
};

/** 체크된 카테고리(settings.categories 는 CATEGORIES 와 같은 순서)의 키워드가 하나라도 있으면 true. 토글 OFF 면 항상 false. */
export function shouldReplace(text: string, settings: Settings): boolean {
  if (!settings.enabled) return false;
  const lower = text.toLowerCase();
  return CATEGORIES.some(
    (cat, i) => settings.categories[i] && KEYWORDS[cat].some((w) => lower.includes(w.toLowerCase())),
  );
}
