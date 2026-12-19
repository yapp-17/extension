// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MARK_TAG } from './dom';
import { Engine } from './engine';
import { MARK_ATTR, SNOW_ATTR } from './marks';
import { REPLACEMENT_TEXT } from './replace';
import { defaultSettings, type State } from './settings';

const PH = 'chrome-extension://x/placeholder.svg';
const state = (p: Partial<State> = {}): State => ({ ...defaultSettings(), mode: 'auto', ...p });
const HTML = '<p id="t">오늘 <b>크리스마스</b> 데이트 코스</p><p id="n">평범</p><a id="l" href="#go">산타 링크</a><img id="i" src="/xmas.png">';
const $ = (id: string) => document.getElementById(id)!;
const marks = () => [...document.querySelectorAll(`[${MARK_ATTR}]`)].map((e) => e.textContent);
const flush = () => new Promise((r) => setTimeout(r, 0));

let e: Engine;
beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = HTML;
  e = new Engine({ placeholder: PH, snowballs: ['a.gif'] });
});
afterEach(() => e.stop());

describe('Engine 실시간 반영', () => {
  it('자동 → 수동 → OFF → 자동: 최종 설정과 같은 상태, 같은 요소 유지', () => {
    const p = $('t');
    (p as unknown as { tag: number }).tag = 1;
    e.start(state());
    expect(p.textContent).toBe(REPLACEMENT_TEXT);
    expect($('i').getAttribute('src')).toBe(PH);

    e.update(state({ mode: 'manual' }));
    expect(p.textContent).toBe('오늘 크리스마스 데이트 코스');
    expect(marks()).toEqual(['크리스마스', '데이트 코스', '산타']);
    expect($('i').getAttribute('src')).toBe('/xmas.png');

    e.update(state({ mode: 'manual', enabled: false }));
    expect(marks()).toEqual([]);
    expect(p.innerHTML).toBe('오늘 <b>크리스마스</b> 데이트 코스');

    e.update(state());
    expect(p.textContent).toBe(REPLACEMENT_TEXT);
    e.update(state({ enabled: false }));
    expect(p.innerHTML).toBe('오늘 <b>크리스마스</b> 데이트 코스');
    expect($('t')).toBe(p);
    expect((p as unknown as { tag: number }).tag).toBe(1);
    expect($('n').textContent).toBe('평범');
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
    e.update(state({ mode: 'manual' }));
    expect(r.querySelector(MARK_TAG)?.textContent).toBe('루돌프');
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

  it('자동 모드에서는 클릭을 가로채지 않는다', () => {
    e.start(state());
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('n').dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });
});
