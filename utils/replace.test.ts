// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { shouldReplace } from './keywords';
import { REPLACEMENT_TEXT, TextReplacer } from './replace';
import { defaultSettings } from './settings';

let r: TextReplacer;
beforeEach(() => {
  r = new TextReplacer();
});

const run = (html: string, s = defaultSettings()) => {
  document.body.innerHTML = html;
  r.process(document, s);
};
const $ = (id: string) => document.getElementById(id)!;

describe('TextReplacer.process', () => {
  it('p 전체를 대체하고 요소는 남긴다', () => {
    run('<p id="a">즐거운 크리스마스 입니다</p>');
    expect($('a').textContent).toBe(REPLACEMENT_TEXT);
  });
  it('인라인 span 의 키워드는 감싼 블록 전체를 대체하고 형제는 유지', () => {
    run('<div><p id="a">앞 <span>Xmas</span> 뒤</p><p id="b">다른 글</p></div>');
    expect($('a').textContent).toBe(REPLACEMENT_TEXT);
    expect($('b').textContent).toBe('다른 글');
  });
  it('하위 블록이 있는 div 는 자식 문장을 지우지 않는다', () => {
    run('<div id="d">santa<p id="c">그대로</p></div>');
    expect($('c').textContent).toBe('그대로');
  });
  it('제외 대상은 건드리지 않는다', () => {
    run('<textarea id="t">크리스마스</textarea><div contenteditable="true" id="e">크리스마스</div><style id="s">/* xmas */</style>');
    expect($('t').textContent).toBe('크리스마스');
    expect($('e').textContent).toBe('크리스마스');
    expect($('s').textContent).toBe('/* xmas */');
  });
  it('토글 OFF 면 그대로', () => {
    run('<p id="a">크리스마스</p>', { ...defaultSettings(), enabled: false });
    expect($('a').textContent).toBe('크리스마스');
  });
  it('다시 처리해도 중복 대체하지 않는다', () => {
    run('<p id="a">크리스마스</p>');
    r.process(document, defaultSettings());
    expect(r.size).toBe(1);
  });
  it('대체 문구는 키워드를 포함하지 않는다', () => {
    expect(shouldReplace(REPLACEMENT_TEXT, defaultSettings())).toBe(false);
  });
});

describe('TextReplacer 복원(MAIN-5)', () => {
  it('restoreAll 은 같은 요소·같은 자식으로 원문을 되돌린다', () => {
    document.body.innerHTML = '<p id="a">앞 <b id="b">크리스마스</b> 뒤</p><div id="d">santa<p>x</p></div>';
    const p = $('a');
    const b = $('b');
    r.process(document, defaultSettings());
    const before = '앞 <b id="b">크리스마스</b> 뒤';
    expect(p.textContent).toBe(REPLACEMENT_TEXT);
    r.restoreAll();
    expect($('a')).toBe(p);
    expect(p.innerHTML).toBe(before);
    expect($('b')).toBe(b);
    expect($('d').innerHTML).toBe('santa<p>x</p>');
  });
  it('reconcile 은 더는 해당하지 않는 것만 되돌린다', () => {
    run('<p id="c">징글벨</p><p id="x">산타</p><p id="m">크리스마스 세일</p>');
    const s = defaultSettings();
    s.categories = [false, true, false, true];
    r.reconcile(s);
    expect($('c').textContent).toBe('징글벨');
    expect($('x').textContent).toBe('산타');
    expect($('m').textContent).toBe(REPLACEMENT_TEXT);
    s.categories = [false, true, false, false];
    r.reconcile(s);
    expect($('m').textContent).toBe('크리스마스 세일');
  });
});
