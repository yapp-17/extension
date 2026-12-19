// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MARK_TAG, OVERLAY_ATTR } from './dom';
import { GIF_MS, HIT_ATTR, IMPACT_MS, MARK_ATTR, Marker, SNOW_ATTR, ensureStyle, throwSnowball } from './marks';

const ALL = [true, true, true, true];
let m: Marker;
beforeEach(() => {
  m = new Marker();
  document.head.innerHTML = '';
});

const run = (html: string, cats = ALL) => {
  document.body.innerHTML = html;
  m.process(document, cats);
};
const marks = (sel = 'body') => [...document.querySelectorAll(`${sel} [${MARK_ATTR}]`)].map((e) => e.textContent);
const $ = (id: string) => document.getElementById(id)!;

describe('Marker.process (MAIN-7)', () => {
  it('키워드 부분만 표시하고 글자는 바꾸지 않는다', () => {
    run('<p id="t">오늘 크리스마스 데이트 코스 추천</p><p id="n">평범한 문장</p>');
    expect(marks('#t')).toEqual(['크리스마스', '데이트 코스']);
    expect(marks('#n')).toEqual([]);
    expect($('t').textContent).toBe('오늘 크리스마스 데이트 코스 추천');
    expect($('t').querySelector(MARK_TAG)!.children.length).toBe(0);
  });
  it('해제된 카테고리와 제외 대상은 표시하지 않는다', () => {
    run('<p id="c">징글벨</p><p id="x">산타</p>', [true, true, false, true]);
    expect(marks('#c')).toEqual([]);
    expect(marks('#x')).toEqual(['산타']);
    run('<textarea>산타</textarea><div contenteditable="true">산타</div><script>"산타"</script><select><option>산타</option></select>');
    expect(marks()).toEqual([]);
  });
  it('인라인 경계에 걸친 키워드는 표시하지 않는다', () => {
    run('<p>크리스<b>마스</b></p>');
    expect(marks()).toEqual([]);
  });
  it('다시 처리해도 중복 표시하지 않는다', () => {
    run('<p>산타</p>');
    m.process(document, ALL);
    expect(marks()).toEqual(['산타']);
  });
});

describe('Marker 복원', () => {
  it('restoreAll 은 원래 텍스트 노드로 되돌린다(innerHTML 동일)', () => {
    document.body.innerHTML = '<p id="t">앞 <b>산타</b> 크리스마스 뒤</p>';
    const node = $('t').lastChild;
    m.process(document, ALL);
    expect(marks('#t')).toEqual(['산타', '크리스마스']);
    m.restoreAll();
    expect($('t').innerHTML).toBe('앞 <b>산타</b> 크리스마스 뒤');
    expect($('t').childNodes.length).toBe(3);
    expect($('t').lastChild).toBe(node);
  });
  it('reconcile: 범위가 바뀐 것만 다시 표시하고 그대로인 표시는 유지한다', () => {
    run('<p id="a">크리스마스 세일 시작</p><p id="b">산타</p>');
    const santa = $('b').querySelector(MARK_TAG)!;
    santa.setAttribute(SNOW_ATTR, '');
    const cats = [true, true, true, false];
    m.reconcile(cats);
    m.process(document, cats);
    expect(marks('#a')).toEqual(['크리스마스']);
    expect($('b').querySelector(MARK_TAG)).toBe(santa);
    expect(santa.hasAttribute(SNOW_ATTR)).toBe(true);
    m.reconcile(ALL);
    m.process(document, ALL);
    expect(marks('#a')).toEqual(['크리스마스 세일']);
    m.restoreAll();
    expect($('a').innerHTML).toBe('크리스마스 세일 시작');
  });
});

describe('ensureStyle', () => {
  it('스타일을 한 번만 넣는다', () => {
    ensureStyle();
    ensureStyle();
    expect(document.querySelectorAll('style').length).toBe(1);
    expect(document.querySelector('style')!.textContent).toContain('infinite');
  });
});

describe('throwSnowball (MAIN-8)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('GIF 를 겹쳐 재생하고, 부딪힐 때 눈으로 덮고, 끝나면 지운다', () => {
    run('<p>산타</p>');
    const mark = document.querySelector(MARK_TAG)!;
    const urls = ['u1.gif', 'u2.gif', 'u3.gif'];
    const img = throwSnowball(mark, urls, () => 0.5)!;
    expect(img.getAttribute('src')).toMatch(/^u2\.gif\?shot=\d+$/);
    expect(img.hasAttribute(OVERLAY_ATTR)).toBe(true);
    expect(img.style.getPropertyValue('position')).toBe('absolute');
    expect(img.style.getPropertyValue('pointer-events')).toBe('none');
    expect(mark.hasAttribute(HIT_ATTR)).toBe(true);
    // 날아가는 중에 다시 눌러도 하나만
    expect(throwSnowball(mark, urls)).toBeUndefined();
    vi.advanceTimersByTime(IMPACT_MS);
    expect(mark.hasAttribute(SNOW_ATTR)).toBe(true);
    expect(mark.textContent).toBe('산타');
    vi.advanceTimersByTime(GIF_MS);
    expect(document.querySelector(`[${OVERLAY_ATTR}]`)).toBeNull();
    // 눈 덮인 키워드는 다시 던지지 않는다
    expect(throwSnowball(mark, urls)).toBeUndefined();
  });
});
