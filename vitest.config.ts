import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// WxtVitest 는 browser.* API 를 메모리 가짜(fakeBrowser)로 대체한다. 단위 테스트는 실제 브라우저 없이 돈다.
export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    // .uroboros/spec 의 E2E(Playwright)는 스펙 저장소 소유이므로 단위 테스트 러너에서 제외한다.
    exclude: ['**/node_modules/**', '**/dist/**', '.output/**', '.wxt/**', '.uroboros/**'],
  },
});
