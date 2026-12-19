import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'X-MAS OFF',
    permissions: ['storage'],
    host_permissions: ['https://yapp17-server.fly.dev/*'],
    web_accessible_resources: [
      { resources: ['placeholder.svg', 'snowball/*.gif'], matches: ['<all_urls>'] },
    ],
  },
});
