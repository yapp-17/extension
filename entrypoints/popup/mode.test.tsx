// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

import { MODE_KEY, STORAGE_KEY, loadMode, loadSettings } from '@/utils/settings';

import App from './App';

afterEach(cleanup);
beforeEach(() => fakeBrowser.reset());

const radios = () => screen.getAllByRole('radio');
const checked = () => radios().map((r) => r.getAttribute('aria-checked'));

describe('제거 모드(MAIN-6)', () => {
  it('최초에는 자동 제거가 선택돼 있고 순서는 자동·수동', async () => {
    render(<App />);
    const group = await screen.findByRole('radiogroup', { name: '제거 모드' });
    expect(group).toBeTruthy();
    expect(radios().map((r) => r.textContent)).toEqual(['자동 제거', '수동 제거']);
    expect(checked()).toEqual(['true', 'false']);
  });

  it('수동 제거를 고르면 저장되고, 다시 눌러도 선택은 유지된다', async () => {
    render(<App />);
    await screen.findByRole('radiogroup');
    await userEvent.click(screen.getByRole('radio', { name: '수동 제거' }));
    expect(checked()).toEqual(['false', 'true']);
    await userEvent.click(screen.getByRole('radio', { name: '수동 제거' }));
    expect(checked()).toEqual(['false', 'true']);
    await waitFor(async () => expect(await loadMode()).toBe('manual'));
  });

  it('모드를 바꿔도 토글·카테고리 저장값은 그대로다', async () => {
    await fakeBrowser.storage.local.set({ [STORAGE_KEY]: { enabled: false, categories: [true, false, true, true] } });
    render(<App />);
    await screen.findByRole('radiogroup');
    await userEvent.click(screen.getByRole('radio', { name: '수동 제거' }));
    await waitFor(async () => expect(await loadMode()).toBe('manual'));
    expect(await loadSettings()).toEqual({ enabled: false, categories: [true, false, true, true] });
  });

  it('알 수 없는 저장값은 자동 제거로 보인다', async () => {
    await fakeBrowser.storage.local.set({ [MODE_KEY]: 'foo' });
    render(<App />);
    await screen.findByRole('radiogroup');
    expect(checked()).toEqual(['true', 'false']);
  });
});
