// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { ImageReplacer } from './images';
import { TextReplacer } from './replace';
import { defaultSettings } from './settings';

const PH = 'chrome-extension://x/placeholder.svg';
const run = (html: string, s = defaultSettings()) => {
  document.body.innerHTML = html;
  const r = new ImageReplacer(PH);
  r.process(document, s);
  return { r, srcs: [...document.querySelectorAll('img')].map((i) => i.getAttribute('src')) };
};

describe('ImageReplacer.process', () => {
  it('키워드 이미지만 대체', () => {
    expect(run('<img src="a.png" alt="크리스마스 트리"><img src="b.png" alt="고양이">').srcs).toEqual([PH, 'b.png']);
  });
  it('picture source 와 figcaption, a href', () => {
    expect(run('<picture><source srcset="xmas.png"><img src="a.png"></picture>').srcs).toEqual([PH]);
    expect(document.querySelector('source')!.hasAttribute('srcset')).toBe(false);
    expect(run('<figure><img src="a.png"><figcaption>징글벨</figcaption></figure>').srcs).toEqual([PH]);
    expect(run('<a href="/christmas-sale"><img src="a.png"></a>').srcs).toEqual([PH]);
  });
  it('토글 OFF·해제 카테고리', () => {
    expect(run('<img src="a.png" alt="크리스마스">', { ...defaultSettings(), enabled: false }).srcs).toEqual(['a.png']);
    const s = { enabled: true, categories: [false, true, true, true] };
    expect(run('<img src="a.png" alt="크리스마스 트리">', s).srcs).toEqual(['a.png']);
    expect(run('<img src="a.png" alt="크리스마스 세일">', s).srcs).toEqual([PH]);
  });
  it('오탐 단어', () => {
    expect(run('<img src="a.png" alt="업데이트 안내"><img src="b.png" alt="데이트">').srcs).toEqual(['a.png', 'b.png']);
    expect(run('<img src="a.png" alt="데이트 코스">').srcs).toEqual([PH]);
  });
});

describe('텍스트 대체가 먼저 실행된 경우', () => {
  it('링크·figcaption 원문 신호를 보존해 이미지를 대체한다', () => {
    const s = defaultSettings();
    document.body.innerHTML =
      '<a href="/x">징글벨 모음<img id="a" src="/a.png"></a><figure><img id="b" src="/b.png"><figcaption>크리스마스 사진</figcaption></figure>';
    new TextReplacer().process(document, s);
    expect(document.querySelector('a')!.textContent).not.toContain('징글벨');
    new ImageReplacer(PH).process(document, s);
    expect(document.getElementById('a')!.getAttribute('src')).toBe(PH);
    expect(document.getElementById('b')!.getAttribute('src')).toBe(PH);
  });
});

describe('ImageReplacer 복원(MAIN-5)', () => {
  it('restoreAll 은 원래 속성으로 되돌린다', () => {
    const { r } = run('<picture><source id="s" srcset="xmas.png 2x"><img id="i" src="a.png" srcset="a2.png 2x" sizes="10px"></picture>');
    r.restoreAll();
    const img = document.getElementById('i')!;
    expect(img.getAttribute('src')).toBe('a.png');
    expect(img.getAttribute('srcset')).toBe('a2.png 2x');
    expect(img.getAttribute('sizes')).toBe('10px');
    expect(document.getElementById('s')!.getAttribute('srcset')).toBe('xmas.png 2x');
  });
  it('reconcile 은 원본 신호로 다시 판별한다', () => {
    const { r } = run('<img id="x" src="/xmas.png"><img id="c" src="a.png" alt="징글벨">');
    r.reconcile({ enabled: true, categories: [true, true, false, true] });
    expect(document.getElementById('x')!.getAttribute('src')).toBe(PH);
    expect(document.getElementById('c')!.getAttribute('src')).toBe('a.png');
  });
});
