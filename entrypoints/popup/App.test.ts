import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('팝업 저장 경로', () => {
  it('저장을 큐·락 기반 update 로 지연시키지 않고 즉시 saveSettings 로 요청한다', () => {
    const src = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');
    expect(src).toContain('saveSettings(next)');
    expect(src).not.toMatch(/saveEnabled|saveCategory/);
  });
});
