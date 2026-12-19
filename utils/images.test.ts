// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { defaultSettings } from './settings';
import { matchCategories, processTree } from './images';

const PH = 'chrome-extension://x/placeholder.png';
const run = (html: string, s = defaultSettings()) => {
  document.body.innerHTML = html;
  processTree(document, s, PH);
  return [...document.querySelectorAll('img')].map((i) => i.getAttribute('src'));
};

describe('matchCategories', () => {
  it('대표 키워드', () => {
    expect(matchCategories('크리스마스 트리')).toContain(0);
    expect(matchCategories('커플')).toEqual([1]);
    expect(matchCategories('JINGLE BELLS')).toEqual([2]);
    expect(matchCategories('/img/xmas_tree.png')).toContain(0);
    expect(matchCategories('a%20xmas.png')).toContain(0);
    expect(matchCategories('연말 특가')).toEqual([3]);
    expect(matchCategories('🎄')).toEqual([0]);
  });
  it('오탐 방지', () => {
    expect(matchCategories('Santander')).toEqual([]);
    expect(matchCategories('scarol')).toEqual([]);
    expect(matchCategories('a couple of cats')).toEqual([]);
    expect(matchCategories('a couple')).toEqual([1]);
  });
});

describe('텍스트 대체가 먼저 실행된 경우', () => {
  it('링크·figcaption 원문 신호를 보존해 이미지를 대체한다', async () => {
    const { processTree: textTree } = await import('./replace');
    const s = defaultSettings();
    document.body.innerHTML =
      '<a href="/x">징글벨 모음<img id="a" src="/a.png"></a><figure><img id="b" src="/b.png"><figcaption>크리스마스 사진</figcaption></figure>';
    textTree(document, s);
    expect(document.querySelector('a')!.textContent).not.toContain('징글벨');
    processTree(document, s, PH);
    expect(document.getElementById('a')!.getAttribute('src')).toBe(PH);
    expect(document.getElementById('b')!.getAttribute('src')).toBe(PH);
  });
});

describe('processTree', () => {
  it('키워드 이미지만 대체', () => {
    expect(run('<img src="a.png" alt="크리스마스 트리"><img src="b.png" alt="고양이">')).toEqual([PH, 'b.png']);
  });
  it('picture source 와 figcaption, a href', () => {
    expect(run('<picture><source srcset="xmas.png"><img src="a.png"></picture>')).toEqual([PH]);
    expect(run('<figure><img src="a.png"><figcaption>징글벨</figcaption></figure>')).toEqual([PH]);
    expect(run('<a href="/christmas-sale"><img src="a.png"></a>')).toEqual([PH]);
  });
  it('토글 OFF·해제 카테고리', () => {
    expect(run('<img src="a.png" alt="크리스마스">', { ...defaultSettings(), enabled: false })).toEqual(['a.png']);
    const s = { enabled: true, categories: [false, true, true, true] };
    expect(run('<img src="a.png" alt="크리스마스 트리">', s)).toEqual(['a.png']);
    expect(run('<img src="a.png" alt="크리스마스 세일">', s)).toEqual([PH]);
  });
});
