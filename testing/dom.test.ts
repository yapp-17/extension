// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

// DOM 을 다루는 코드(콘텐츠 스크립트 등)의 테스트 기준 예시다. 파일 맨 위 주석 한 줄로 그 파일만 jsdom 환경에서 돈다.
describe('jsdom 환경', () => {
  it('DOM 을 만들고 읽는다', () => {
    document.body.innerHTML = '<p id="a">안녕</p>';
    expect(document.getElementById('a')?.textContent).toBe('안녕');
  });
});
