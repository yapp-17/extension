// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { applySettings, processTree, REPLACEMENT_TEXT } from './replace';
import { defaultSettings } from './settings';

const on = defaultSettings();
const off = { ...on, enabled: false };

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('실시간 반영·복원', () => {
  it('토글 OFF 시 인라인 구조까지 복원하고 같은 요소를 유지한다', () => {
    const original = '앞 <span class="x">크리스마스</span> 뒤 <b>문장</b>';
    document.body.innerHTML = `<div><p id="t">${original}</p><p id="k">평범</p></div>`;
    const p = document.getElementById('t')!;
    processTree(document, on);
    expect(p.textContent).toBe(REPLACEMENT_TEXT);
    applySettings(off);
    expect(p.innerHTML).toBe(original);
    expect(document.getElementById('t')).toBe(p);
    applySettings(on);
    expect(p.textContent).toBe(REPLACEMENT_TEXT);
    applySettings(off);
    expect(p.innerHTML).toBe(original);
    expect(document.getElementById('k')!.textContent).toBe('평범');
  });

  it('OFF 로 열린 페이지는 ON 시 대체된다', () => {
    document.body.innerHTML = '<div><p id="t">산타</p></div>';
    applySettings(off);
    expect(document.getElementById('t')!.textContent).toBe('산타');
    applySettings(on);
    expect(document.getElementById('t')!.textContent).toBe(REPLACEMENT_TEXT);
  });

  it('카테고리 해제는 다른 체크된 카테고리 키워드가 없을 때만 복원한다', () => {
    document.body.innerHTML = '<div><p id="c">징글벨</p><p id="m">크리스마스 세일</p></div>';
    processTree(document, on);
    const noCarol = { ...on, categories: [true, true, false, true] };
    applySettings(noCarol);
    expect(document.getElementById('c')!.textContent).toBe('징글벨');
    expect(document.getElementById('m')!.textContent).toBe(REPLACEMENT_TEXT);
    const onlyCoupleCarol = { ...on, categories: [false, true, true, false] };
    applySettings(onlyCoupleCarol);
    expect(document.getElementById('m')!.textContent).toBe('크리스마스 세일');
    expect(document.getElementById('c')!.textContent).toBe(REPLACEMENT_TEXT);
  });

  it('제외 대상은 바뀌지 않는다', () => {
    document.body.innerHTML = '<textarea id="ta">크리스마스</textarea><div id="ce" contenteditable="true">크리스마스</div>';
    applySettings(on);
    applySettings(off);
    expect(document.getElementById('ta')!.textContent).toBe('크리스마스');
    expect(document.getElementById('ce')!.textContent).toBe('크리스마스');
  });
});
