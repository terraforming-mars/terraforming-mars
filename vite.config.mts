import fs from 'node:fs';
import path from 'node:path';
import {defineConfig, type Plugin, type ProxyOptions, type ViteDevServer} from 'vite';
import vue from '@vitejs/plugin-vue';
import checker from 'vite-plugin-checker';

// The service worker is empty, but must exist at /sw.js for the notification fallback
// (WaitingFor.vue uses navigator.serviceWorker.ready). Emit it in builds and serve it in dev.
function serviceWorker(): Plugin {
  return {
    name: 'terraforming-mars-service-worker',
    generateBundle() {
      this.emitFile({type: 'asset', fileName: 'sw.js', source: ''});
    },
    configureServer(server) {
      server.middlewares.use('/sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end('');
      });
    },
  };
}

// The Node server, which Vite forwards server routes to in development.
const SERVER_TARGET = 'http://localhost:8080';

// Server routes that must reach the Node server while Vite serves the app in development.
// Client-side routes (/, /player, /cards, /new-game, ...) fall through to Vite's SPA fallback.
const SERVER_PATHS = [
  '/api',
  '/assets',
  '/favicon.ico',
  '/auth',
  '/reset',
  '/autopass',
  '/end_game_log',
  '/load_game',
  '/player/input',
];

// Pages whose redirects and validations must also run in dev. The server answers them with
// the built page, so serverCheckedPages() swaps in Vite's page when the server allows one.
const SERVER_CHECKED_PAGES = [
  '/game',
  '/load',
  '/games-overview',
];

// Serves Vite's development page in place of the built page the server sends for SERVER_CHECKED_PAGES.
// Any other response, such as a redirect or an error, passes through as the server sent it.
function serverCheckedPages(): Plugin {
  let devServer: ViteDevServer | undefined;
  const options: ProxyOptions = {
    target: SERVER_TARGET,
    changeOrigin: false,
    selfHandleResponse: true,
    configure: (proxy) => {
      proxy.on('proxyRes', async (proxyRes, req, res) => {
        const isPage = proxyRes.statusCode === 200 && proxyRes.headers['content-type']?.startsWith('text/html');
        if (!isPage || devServer === undefined) {
          res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
          proxyRes.pipe(res);
          return;
        }
        proxyRes.resume();
        const html = await devServer.transformIndexHtml(req.url ?? '/', fs.readFileSync('index.html', 'utf8'));
        res.writeHead(200, {'Content-Type': 'text/html'});
        res.end(html);
      });
    },
  };
  return {
    name: 'terraforming-mars-server-checked-pages',
    config() {
      return {server: {proxy: Object.fromEntries(SERVER_CHECKED_PAGES.map((prefix) => [prefix, options]))}};
    },
    configureServer(server) {
      devServer = server;
    },
  };
}

const proxy = Object.fromEntries(SERVER_PATHS.map((prefix) => [
  prefix,
  {target: SERVER_TARGET, changeOrigin: false},
]));

export default defineConfig({
  plugins: [
    vue({template: {transformAssetUrls: false}}),
    serviceWorker(),
    serverCheckedPages(),
    // Type checks in dev only; builds rely on `npm run lint:client`, which CI runs.
    checker({vueTsc: {tsconfigPath: 'tsconfig.vue-tsc.json'}, enableBuild: false}),
  ],
  publicDir: false,
  resolve: {
    alias: [
      {find: '@', replacement: path.resolve(import.meta.dirname, 'src')},
      {find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js'},
    ],
  },
  define: {
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  css: {
    preprocessorOptions: {
      less: {
        // Same shared tokens and mixins as the <style lang="less"> blocks had before the Vite migration.
        additionalData: '@import "variables.less"; @import "mixins.less";',
        paths: [path.resolve(import.meta.dirname, 'src/styles')],
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy,
    watch: {
      ignored: ['**/build/**', '**/local/**', '**/logs/**', '**/db/**'],
    },
  },
  build: {
    outDir: 'build',
    emptyOutDir: false,
    target: 'es2021',
    sourcemap: 'hidden',
    // One stylesheet for the whole app, generated from the Less link in index.html.
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(import.meta.dirname, 'index.html'),
      output: {
        entryFileNames: 'main-[hash].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (asset) => {
          const name = asset.names?.[0] ?? asset.name ?? '';
          // One stylesheet at the build root; images referenced from it keep the /assets namespace
          return name.endsWith('.css') ? 'client-[hash].css' : 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
