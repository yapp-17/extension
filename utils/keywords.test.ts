import { describe, expect, it } from 'vitest';

import { KEYWORDS, keywordRanges, matchCategories, shouldReplace } from './keywords';
import { defaultSettings } from './settings';

const ALL = [true, true, true, true];
const marked = (text: string, cats = ALL) => keywordRanges(text, cats).map((r) => text.slice(r.start, r.end));

describe('matchCategories (text)', () => {
  it('최소 보장 키워드를 모두 대소문자 무시로 잡는다', () => {
    KEYWORDS.forEach((list, i) => {
      for (const w of list) {
        expect(matchCategories(`x ${w.toUpperCase()} y`)).toContain(i);
        expect(matchCategories(`x ${w} y`)).toContain(i);
      }
    });
  });
  it('영문 단어 경계와 구분자', () => {
    expect(matchCategories('Santander')).toEqual([]);
    expect(matchCategories('scarol')).toEqual([]);
    expect(matchCategories('xmas_tree')).toContain(0);
    expect(matchCategories('Merry-Christmas')).toContain(0);
    expect(matchCategories('jingle_bells')).toEqual([2]);
  });
  it('a couple of 는 커플이 아니다', () => {
    expect(matchCategories('a couple of days')).toEqual([]);
    expect(matchCategories('a cute couple')).toEqual([1]);
  });
  it('오탐 단어는 잡지 않고, 조사는 붙어도 잡는다', () => {
    for (const w of ['트리', '데이트', '업데이트', '트리거', '스트리밍', '엔트리', '스트리트']) {
      expect(matchCategories(w)).toEqual([]);
    }
    expect(matchCategories('크리스마스를')).toContain(0);
    expect(matchCategories('커플이')).toEqual([1]);
  });
  it('여러 카테고리에 걸친 텍스트', () => {
    const s = defaultSettings();
    s.categories = [false, true, true, true];
    expect(shouldReplace('크리스마스 세일', s)).toBe(true);
    s.categories = [false, true, true, false];
    expect(shouldReplace('크리스마스 세일', s)).toBe(false);
    expect(shouldReplace('크리스마스', { ...defaultSettings(), enabled: false })).toBe(false);
  });
});

describe('matchCategories (url)', () => {
  it('파일명·퍼센트 인코딩', () => {
    expect(matchCategories('/img/xmas_tree.png', 'url')).toContain(0);
    expect(matchCategories('a%20xmas.png', 'url')).toContain(0);
    expect(matchCategories('/christmas%20sale.png', 'url')).toContain(3);
    expect(matchCategories('%ED%81%AC%EB%A6%AC%EC%8A%A4%EB%A7%88%EC%8A%A4.jpg', 'url')).toContain(0);
  });
});

describe('keywordRanges (MAIN-7 표시 범위)', () => {
  it('키워드 부분만, 덮는 글자가 가장 많은 조합', () => {
    expect(marked('오늘 크리스마스 데이트 코스 추천')).toEqual(['크리스마스', '데이트 코스']);
    expect(marked('크리스마스 세일 시작')).toEqual(['크리스마스 세일']);
    expect(marked('Merry Christmas and Jingle Bells')).toEqual(['Merry Christmas', 'Jingle Bells']);
  });
  it('체크된 카테고리 키워드만 후보로 한다', () => {
    expect(marked('크리스마스 세일 시작', [true, true, true, false])).toEqual(['크리스마스']);
    expect(marked('크리스마스 세일 시작', [false, true, true, true])).toEqual(['크리스마스 세일']);
    expect(marked('징글벨 산타', [true, true, false, true])).toEqual(['산타']);
  });
  it('일치 규칙은 자동 제거와 같다', () => {
    expect(marked('Santander scarol a couple of days')).toEqual([]);
    expect(marked('업데이트 트리거 스트리밍')).toEqual([]);
    expect(marked('xmas_tree 와 커플이')).toEqual(['xmas', '커플']);
  });
  it('같은 키워드가 여러 번 나오면 각각', () => {
    expect(marked('산타 산타 santa')).toEqual(['산타', '산타', 'santa']);
  });
});
