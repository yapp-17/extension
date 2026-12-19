// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

// React 컴포넌트(팝업 등)의 테스트 기준 예시다. 전역 afterEach 가 없으므로 cleanup 을 직접 등록한다.
afterEach(cleanup);

function Toggle() {
  const [on, setOn] = useState(true);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
      {on ? '켜짐' : '꺼짐'}
    </button>
  );
}

describe('React 테스트 환경', () => {
  it('렌더링하고 클릭으로 상태를 바꾼다', async () => {
    render(<Toggle />);
    const button = screen.getByRole('button');
    expect(button.textContent).toBe('켜짐');
    await userEvent.click(button);
    expect(button.textContent).toBe('꺼짐');
  });
});
