import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { cmsMiddleware } from './server/cms.js';

export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/server/**'] } },
  plugins: [{
    name: 'su-quan-cms',
    configureServer(server) { server.middlewares.use(cmsMiddleware()); },
    configurePreviewServer(server) { server.middlewares.use(cmsMiddleware()); },
  }, {
    name: 'preload-map-engine',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { path, bundle }) {
        const mapPage = path === '/quanh-ta/index.html' || path === '/quanh-ta/';
        if (!mapPage && path !== '/index.html' && path !== '/') return;
        const mapChunk = bundle && Object.values(bundle).find(entry =>
          entry.type === 'chunk' && entry.facadeModuleId?.endsWith('/quanh-ta/map.js'));
        const href = bundle ? mapChunk && '/' + mapChunk.fileName : '/quanh-ta/map.js';
        if (!href) return;
        if (mapPage) return [{ tag: 'link', attrs: { rel: 'modulepreload', href, crossorigin: true }, injectTo: 'head-prepend' }];
        return [{ tag: 'meta', attrs: { name: 'map-engine', content: href }, injectTo: 'head' }];
      },
    },
  }],
  build: {
    rolldownOptions: {
      input: {
        'su-quan': fileURLToPath(new URL('./index.html', import.meta.url)),
        'quanh-ta': fileURLToPath(new URL('./quanh-ta/index.html', import.meta.url)),
        'admin': fileURLToPath(new URL('./admin/index.html', import.meta.url)),
      },
    },
  },
});
