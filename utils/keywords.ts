import type { Settings } from './settings';

/**
 * 카테고리별 최소 보장 키워드(MAIN-3·4 계약의 공통 목록). CATEGORIES 와 같은 순서다.
 * `트리`, `데이트` 단독은 오탐(`트리거`, `업데이트` 등)이 커서 넣지 않는다.
 */
export const KEYWORDS: readonly (readonly string[])[] = [
  ['크리스마스', '메리크리스마스', '성탄', '크리스마스이브', '산타', '루돌프', 'christmas', 'xmas', 'merry christmas', 'christmas tree', 'santa', 'rudolph', '🎄', '🎅'],
  ['커플', '연인', '남자친구', '여자친구', '남친', '여친', 'couple', '솔로 탈출', '솔로탈출', '데이트 코스', '크리스마스 데이트'],
  ['캐럴', '캐롤', '징글벨', 'carol', 'jingle bells'],
  ['크리스마스 세일', '크리스마스 특가', '연말 특가', '홀리데이 세일', 'christmas sale', 'xmas sale', 'holiday sale'],
];

/** text: 페이지 글자. url: 이미지 메타데이터(파일명·URL, `%20` 구분자와 퍼센트 인코딩 허용). */
export type MatchKind = 'text' | 'url';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SEP: Record<MatchKind, string> = { text: '(?: |_|-|\\+)', url: '(?: |_|-|\\+|%20)' };

function pattern(kw: string, kind: MatchKind): RegExp {
  const body = kw.split(' ').map(escape).join(SEP[kind]);
  if (!/[a-z]/i.test(kw)) return new RegExp(body, 'gi'); // 한글·이모지: 부분 일치
  // 영문: 앞뒤에 영문·숫자가 붙지 않아야 한다(단어 경계). URL 에서는 `%xx` 바로 뒤도 경계로 본다.
  const before = kind === 'url' ? '(?:(?<![a-z0-9])|(?<=%[0-9a-f]{2}))' : '(?<![a-z0-9])';
  return new RegExp(`${before}${body}(?![a-z0-9])`, 'gi');
}

const PATTERNS: Record<MatchKind, RegExp[][]> = {
  text: KEYWORDS.map((l) => l.map((k) => pattern(k, 'text'))),
  url: KEYWORDS.map((l) => l.map((k) => pattern(k, 'url'))),
};

const A_COUPLE_OF: Record<MatchKind, RegExp> = {
  text: /(?<![a-z0-9])a(?: |_|-|\+)+couple(?: |_|-|\+)+of(?![a-z0-9])/gi,
  url: /(?<![a-z0-9])a(?: |_|-|\+|%20)+couple(?: |_|-|\+|%20)+of(?![a-z0-9])/gi,
};

/** `a couple of` 를 같은 길이의 공백으로 가린다. 글자 위치가 그대로라 일치 범위 계산에도 쓸 수 있다. */
const mask = (t: string, kind: MatchKind) => t.replace(A_COUPLE_OF[kind], (m) => ' '.repeat(m.length));

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const test = (p: RegExp, s: string) => {
  p.lastIndex = 0;
  return p.test(s);
};

/** 텍스트가 해당하는 카테고리 인덱스 목록 */
export function matchCategories(text: string, kind: MatchKind = 'text'): number[] {
  const variants = (kind === 'url' ? [text, safeDecode(text)] : [text]).map((t) => mask(t, kind));
  const out: number[] = [];
  PATTERNS[kind].forEach((ps, i) => {
    if (variants.some((v) => ps.some((p) => test(p, v)))) out.push(i);
  });
  return out;
}

/** 체크된 카테고리 중 하나라도 해당하면 true. 토글 OFF 면 항상 false. */
export function shouldReplace(text: string, settings: Settings, kind: MatchKind = 'text'): boolean {
  if (!settings.enabled) return false;
  return matchCategories(text, kind).some((i) => settings.categories[i]);
}

export interface Range {
  start: number;
  end: number;
}

/**
 * 수동 제거의 표시 범위(MAIN-7). 체크된 카테고리 키워드의 모든 출현을 후보로 두고,
 * 서로 겹치지 않으면서 덮는 글자 수가 가장 많은 조합을 고른다. 같으면 왼쪽에서 시작하는 더 긴 일치를 고른다.
 * 예: `크리스마스 세일` → 하나로, `크리스마스 데이트 코스` → `크리스마스` + `데이트 코스`.
 */
export function keywordRanges(text: string, categories: readonly boolean[]): Range[] {
  const masked = mask(text, 'text');
  const n = text.length;
  const byStart: Range[][] = Array.from({ length: n + 1 }, () => []);
  let any = false;
  PATTERNS.text.forEach((ps, i) => {
    if (!categories[i]) return;
    for (const p of ps) {
      p.lastIndex = 0;
      for (const m of masked.matchAll(p)) {
        if (!m[0].length) continue;
        byStart[m.index]!.push({ start: m.index, end: m.index + m[0].length });
        any = true;
      }
    }
  });
  if (!any) return [];
  // best[p]: 위치 p 부터 끝까지 덮을 수 있는 최대 글자 수, pick[p]: 그 최적에서 p 에 놓는 일치
  const best = new Array<number>(n + 1).fill(0);
  const pick = new Array<Range | null>(n + 1).fill(null);
  for (let p = n - 1; p >= 0; p--) {
    let take = -1;
    let choice: Range | null = null;
    for (const c of byStart[p]!) {
      const v = c.end - c.start + best[c.end]!;
      if (v > take || (v === take && choice && c.end > choice.end)) {
        take = v;
        choice = c;
      }
    }
    if (choice && take >= best[p + 1]!) {
      best[p] = take;
      pick[p] = choice;
    } else best[p] = best[p + 1]!;
  }
  const out: Range[] = [];
  for (let p = 0; p < n; ) {
    const c = pick[p];
    if (c) {
      out.push(c);
      p = c.end;
    } else p++;
  }
  return out;
}
