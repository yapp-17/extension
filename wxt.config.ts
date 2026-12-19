import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'X-MAS OFF',
    permissions: ['storage'],
    web_accessible_resources: [
      { resources: ['placeholder.svg', 'snowball/*.gif'], matches: ['<all_urls>'] },
    ],
  },
});
