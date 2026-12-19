// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { KEYWORDS, shouldReplace } from './keywords';
import { processTree, REPLACEMENT_TEXT } from './replace';
import { CATEGORIES, defaultSettings } from './settings';

/** 카테고리 이름 → settings.categories 의 인덱스 */
const idx = (name: (typeof CATEGORIES)[number]) => CATEGORIES.indexOf(name);

const run = (html: string, s = defaultSettings()) => {
  document.body.innerHTML = html;
  processTree(document, s);
};
const txt = (id: string) => document.getElementById(id)!.textContent;

describe('shouldReplace', () => {
  it('모든 최소 키워드와 대소문자 변형을 잡는다', () => {
    for (const w of Object.values(KEYWORDS).flat()) {
      expect(shouldReplace(`x ${w.toUpperCase()} y`, defaultSettings())).toBe(true);
    }
  });
  it('영문 단어 경계·한글 오탐 방지(업데이트, 트리거, Santander)', () => {
    const s = defaultSettings();
    for (const t of ['업데이트 안내', '트리거', 'Santander', 'a couple of days']) expect(shouldReplace(t, s)).toBe(false);
    for (const t of ['xmas_tree', '솔로탈출', '크리스마스 데이트']) expect(shouldReplace(t, s)).toBe(true);
  });
  it('겹치는 카테고리가 모두 해제되면 유지', () => {
    const s = { ...defaultSettings(), categories: [false, true, true, false] };
    expect(shouldReplace('크리스마스 세일 안내', s)).toBe(false);
  });
  it('키워드가 없으면 false',() => expect(shouldReplace('안녕', defaultSettings())).toBe(false));
  it('토글 OFF', () => {
    expect(shouldReplace('christmas', { ...defaultSettings(), enabled: false })).toBe(false);
  });
  it('카테고리 해제/중복 카테고리', () => {
    const s = defaultSettings();
    s.categories[idx('캐럴')] = false;
    expect(shouldReplace('carol', s)).toBe(false);
    expect(shouldReplace('크리스마스 세일', s)).toBe(true);
    s.categories[idx('크리스마스')] = false;
    expect(shouldReplace('크리스마스 세일', s)).toBe(true);
    s.categories[idx('크리스마스 광고')] = false;
    expect(shouldReplace('크리스마스 세일', s)).toBe(false);
  });
});

describe('processTree', () => {
  it('p 전체를 대체하고 요소는 남긴다', () => {
    run('<p id="a">즐거운 크리스마스 입니다</p>');
    expect(txt('a')).toBe(REPLACEMENT_TEXT);
  });
  it('인라인 span 의 키워드는 감싼 블록 전체를 대체하고 형제는 유지', () => {
    run('<div><p id="a">앞 <span>Xmas</span> 뒤</p><p id="b">다른 글</p></div>');
    expect(txt('a')).toBe(REPLACEMENT_TEXT);
    expect(txt('b')).toBe('다른 글');
  });
  it('하위 블록이 있는 div 는 자식 문장을 지우지 않는다', () => {
    run('<div id="d">santa<p id="c">그대로</p></div>');
    expect(txt('c')).toBe('그대로');
  });
  it('제외 대상은 건드리지 않는다', () => {
    run('<textarea id="t">크리스마스</textarea><div contenteditable="true" id="e">크리스마스</div><style id="s">/* xmas */</style>');
    expect(txt('t')).toBe('크리스마스');
    expect(txt('e')).toBe('크리스마스');
    expect(txt('s')).toBe('/* xmas */');
  });
  it('토글 OFF 면 그대로', () => {
    run('<p id="a">크리스마스</p>', { ...defaultSettings(), enabled: false });
    expect(txt('a')).toBe('크리스마스');
  });
  it('대체 문구는 키워드를 포함하지 않는다', () => {
    expect(shouldReplace(REPLACEMENT_TEXT, defaultSettings())).toBe(false);
  });
});
