import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'X-MAS OFF',
    permissions: ['storage'],
    web_accessible_resources: [{ resources: ['placeholder.svg'], matches: ['<all_urls>'] }],
  },
});
