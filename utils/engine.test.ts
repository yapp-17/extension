// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MARK_TAG } from './dom';
import { Engine } from './engine';
import { MARK_ATTR, SNOW_ATTR } from './marks';
import { defaultSettings, type State } from './settings';

const PH = 'chrome-extension://x/placeholder.svg';
const state = (p: Partial<State> = {}): State => ({ ...defaultSettings(), mode: 'auto', ...p });
const HTML = '<p id="t">오늘 <b>크리스마스</b> 데이트 코스</p><p id="n">평범</p><a id="l" href="#go">산타 링크</a><img id="i" src="/xmas.png">';
const ORIGINAL_T = '오늘 <b>크리스마스</b> 데이트 코스';
const $ = (id: string) => document.getElementById(id)!;
const marks = () => [...document.querySelectorAll(`[${MARK_ATTR}]`)];
const words = () => marks().map((e) => e.textContent);
const snowed = () => marks().map((e) => e.hasAttribute(SNOW_ATTR));
const flush = () => new Promise((r) => setTimeout(r, 0));

let e: Engine;
beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = HTML;
  e = new Engine({ placeholder: PH, snowballs: ['a.gif'] });
});
afterEach(() => e.stop());

describe('자동 제거: 키워드를 처음부터 눈으로 덮는다', () => {
  it('키워드만 눈 덮임, 글자·나머지 문장은 그대로, 이미지는 대체', () => {
    e.start(state());
    expect(words()).toEqual(['크리스마스', '데이트 코스', '산타']);
    expect(snowed()).toEqual([true, true, true]);
    expect($('t').textContent).toBe('오늘 크리스마스 데이트 코스');
    expect($('n').textContent).toBe('평범');
    expect($('i').getAttribute('src')).toBe(PH);
    expect(document.querySelector('style[data-xmas-style]')).not.toBeNull();
  });

  it('클릭을 가로채지 않는다(링크는 그대로 동작)', () => {
    e.start(state());
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('l').querySelector(MARK_TAG)!.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(document.querySelector('[data-xmas-overlay]')).toBeNull();
  });
});

describe('Engine 실시간 반영', () => {
  it('자동 → 수동 → OFF → 자동 → OFF: 최종 설정과 같은 상태, 같은 요소 유지', () => {
    const p = $('t');
    (p as unknown as { tag: number }).tag = 1;
    e.start(state());
    expect(snowed()).toEqual([true, true, true]);

    e.update(state({ mode: 'manual' }));
    expect(words()).toEqual(['크리스마스', '데이트 코스', '산타']);
    expect(snowed()).toEqual([false, false, false]);
    expect($('i').getAttribute('src')).toBe('/xmas.png');

    e.update(state({ mode: 'manual', enabled: false }));
    expect(marks()).toEqual([]);
    expect(p.innerHTML).toBe(ORIGINAL_T);

    e.update(state());
    expect(snowed()).toEqual([true, true, true]);
    e.update(state({ enabled: false }));
    expect(p.innerHTML).toBe(ORIGINAL_T);
    expect($('t')).toBe(p);
    expect((p as unknown as { tag: number }).tag).toBe(1);
    expect($('i').getAttribute('src')).toBe('/xmas.png');
  });

  it('카테고리 해제는 그 키워드만 눈을 걷는다', () => {
    e.start(state());
    e.update(state({ categories: [false, true, true, true] }));
    expect(words()).toEqual(['데이트 코스']);
    expect($('t').innerHTML).toBe('오늘 <b>크리스마스</b> <xmas-off-mark data-xmas-keyword="" data-xmas-snow="">데이트 코스</xmas-off-mark>');
  });

  it('동적으로 추가된 콘텐츠도 현재 모드로 처리한다', async () => {
    e.start(state({ mode: 'manual' }));
    const q = document.createElement('p');
    q.textContent = '징글벨 소리';
    document.body.append(q);
    await flush();
    expect(q.querySelector(MARK_TAG)?.textContent).toBe('징글벨');
    e.update(state({ enabled: false }));
    const r = document.createElement('p');
    r.textContent = '루돌프';
    document.body.append(r);
    await flush();
    expect(r.innerHTML).toBe('루돌프');
    e.update(state());
    expect(r.querySelector(MARK_TAG)?.hasAttribute(SNOW_ATTR)).toBe(true);
  });

  it('수동 모드에서 링크 안 키워드를 누르면 이동하지 않고 눈덩이를 던진다', () => {
    e.start(state({ mode: 'manual' }));
    const mark = $('l').querySelector(MARK_TAG)!;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    mark.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(document.querySelector('[data-xmas-overlay]')).not.toBeNull();
    expect(mark.hasAttribute(SNOW_ATTR)).toBe(false);
  });
});
