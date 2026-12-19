import { describe, expect, it } from 'vitest';
import src from './App.tsx?raw';

describe('팝업 저장 경로', () => {
  it('저장을 큐·락 기반 update 로 지연시키지 않고 즉시 saveSettings 로 요청한다', () => {
    expect(src).toContain('saveSettings(next)');
    expect(src).not.toMatch(/saveEnabled|saveCategory/);
  });
});
