import { CATEGORIES } from './settings';
import { originalTexts } from './origtext';
import type { Settings } from './settings';

/** CATEGORIES 와 같은 순서의 키워드 목록 */
export const KEYWORDS: string[][] = [
  ['크리스마스', '메리크리스마스', '성탄', '크리스마스이브', '산타', '루돌프', 'christmas', 'xmas', 'merry christmas', 'christmas tree', 'santa', 'rudolph', '🎄', '🎅'],
  ['커플', '연인', '남자친구', '여자친구', '남친', '여친', 'couple', '솔로 탈출', '솔로탈출', '데이트 코스', '크리스마스 데이트'],
  ['캐럴', '캐롤', '징글벨', 'carol', 'jingle bells'],
  ['크리스마스 세일', '크리스마스 특가', '연말 특가', '홀리데이 세일', 'christmas sale', 'xmas sale', 'holiday sale'],
];

const SEP = '(?: |_|-|\\+|%20)';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildPattern(kw: string): RegExp {
  if (/[a-z]/i.test(kw)) {
    const body = kw.split(' ').map(escape).join(SEP);
    return new RegExp(`(?:(?<![a-z0-9])|(?<=%[0-9a-f]{2}))${body}(?![a-z0-9])`, 'i');
  }
  return new RegExp(escape(kw).replace(/ /g, SEP), 'i');
}

const PATTERNS: RegExp[][] = KEYWORDS.map((l) => l.map(buildPattern));
const A_COUPLE_OF = /(?<![a-z0-9])a(?: |_|-|\+|%20)+couple(?: |_|-|\+|%20)+of(?![a-z0-9])/gi;

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** 텍스트가 해당하는 카테고리 인덱스 목록 */
export function matchCategories(text: string): number[] {
  const variants = [text, safeDecode(text)].map((t) => t.replace(A_COUPLE_OF, ' '));
  const out: number[] = [];
  PATTERNS.forEach((ps, i) => {
    if (variants.some((v) => ps.some((p) => p.test(v)))) out.push(i);
  });
  return out;
}

/** 이미지 메타데이터 신호 텍스트들 */
export function imageSignals(img: HTMLImageElement): string[] {
  const s: string[] = [];
  const add = (v: string | null | undefined) => {
    if (v) s.push(v);
  };
  add(img.getAttribute('alt'));
  add(img.getAttribute('title'));
  add(img.getAttribute('src'));
  add(img.getAttribute('srcset'));
  const pic = img.parentElement;
  if (pic && pic.tagName === 'PICTURE') {
    pic.querySelectorAll('source').forEach((src) => add(src.getAttribute('srcset')));
  }
  const a = img.closest('a');
  if (a) {
    add(a.getAttribute('href'));
    add(a.getAttribute('title'));
    add(a.textContent);
    originalTexts(a).forEach(add);
  }
  const fig = img.closest('figure');
  if (fig) fig.querySelectorAll('figcaption').forEach((c) => {
      add(c.textContent);
      originalTexts(c).forEach(add);
    });
  return s;
}

export function shouldReplace(img: HTMLImageElement, settings: Settings): boolean {
  if (!settings.enabled) return false;
  const cats = new Set<number>();
  for (const t of imageSignals(img)) matchCategories(t).forEach((i) => cats.add(i));
  return CATEGORIES.some((_, i) => cats.has(i) && settings.categories[i]);
}

export function replaceImage(img: HTMLImageElement, placeholderUrl: string): void {
  const pic = img.parentElement;
  if (pic && pic.tagName === 'PICTURE') {
    pic.querySelectorAll('source').forEach((s) => {
      s.removeAttribute('srcset');
      s.removeAttribute('src');
    });
  }
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
  img.src = placeholderUrl;
}

/** 루트 아래(및 루트 자신)의 img 를 검사해 대체한다. */
export function processTree(root: ParentNode | Element, settings: Settings, placeholderUrl: string): void {
  const imgs: HTMLImageElement[] = [];
  if (root instanceof HTMLImageElement) imgs.push(root);
  root.querySelectorAll('img').forEach((i) => imgs.push(i));
  for (const img of imgs) {
    if (img.getAttribute('src') === placeholderUrl) continue;
    if (shouldReplace(img, settings)) replaceImage(img, placeholderUrl);
  }
}
