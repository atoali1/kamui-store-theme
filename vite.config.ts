import { defineConfig } from 'vite';
import { twilightReact } from '@salla.sa/twilight-theme-engine/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';

import type { Plugin } from 'vite';

/**
 * Dev-only middleware so Salla's `twilightMiddleware()` treats private LAN and
 * Tailscale IPv4 hosts (`192.168.*`, `10.*`, `172.16-31.*`, `100.64-127.*`) the
 * same as `localhost` for path-based `/dev-<store>` preview resolution.
 * Production builds are completely unaffected (`apply: 'serve'`).
 */
const PRIVATE_IPV4_HOST_RE =
  /^(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3})(?::(\d+))?$/;

function kamuiNetworkDevHostPlugin(): Plugin {
  const rewritePrivateHost = (req: {
    headers: Record<string, string | string[] | undefined>;
    rawHeaders?: string[];
  }) => {
    const rawHost = Array.isArray(req.headers.host) ? req.headers.host[0] : req.headers.host;
    if (rawHost && PRIVATE_IPV4_HOST_RE.test(rawHost)) {
      const port = rawHost.includes(':') ? rawHost.split(':')[1] : '5173';
      const localHost = `localhost:${port}`;
      req.headers['x-kamui-original-host'] = rawHost;
      req.headers.host = localHost;
      delete req.headers['x-forwarded-host'];
      // Miniflare / Cloudflare workerd reads rawHeaders directly — keep them in sync!
      if (Array.isArray(req.rawHeaders)) {
        for (let i = 0; i < req.rawHeaders.length - 1; i += 2) {
          const key = req.rawHeaders[i]?.toLowerCase();
          if (key === 'host' || key === 'x-forwarded-host') {
            req.rawHeaders[i + 1] = localHost;
          }
        }
      }
    }
  };
  return {
    name: 'kamui-network-dev-host',
    enforce: 'pre',
    apply: 'serve',
    configureServer(server) {
      server.httpServer?.prependListener('request', (req) => rewritePrivateHost(req));
      server.middlewares.use((req, _res, next) => {
        rewritePrivateHost(req);
        next();
      });
    },
  };
}

export default defineConfig(async () => ({
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
  },
  plugins: [
    kamuiNetworkDevHostPlugin(),
    // twilightReact() registers and configures the SSR runtime, so a theme
    // configures no server runtime of its own.
    ...(await twilightReact({
      localesDir: './locales',
    })),
    visualizer({
      open: false,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html',
    }),
  ],
  resolve: {
    alias: [
      // Swiper's stylesheets otherwise land in a per-chunk CSS file that the
      // framework links render-blocking on every page. The same rules ship in
      // app/styles/vendor/swiper.css via app.css and critical.scss instead.
      {
        find: /^swiper\/css(\/navigation|\/autoplay)?$/,
        replacement: path.resolve(import.meta.dirname, './app/lib/empty-css.ts'),
      },
    ],
    // Singleton libs whose React context must be shared between the app and the
    // engine's bundled screens/components (they call useSuspenseQuery /
    // useTranslation but don't own these). Without dedupe the strict published
    // layout resolves a second copy → "No QueryClient set" / missing i18n context.
    dedupe: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      '@tanstack/react-router',
      '@tanstack/react-query',
      'react-i18next',
      'i18next',
    ],
  },
  environments: {
    ssr: {
      // The workerd SSR runner can't execute raw CommonJS ("module is not
      // defined") and SSR environments don't pre-bundle deps by default. Pre-
      // optimize the CJS deps that reach SSR: @tanstack/react-query (so the
      // engine's QueryClientProvider and route loaders share one
      // QueryClientContext) and the engine's i18n chain
      // (react-i18next → html-parse-stringify → void-elements, use-sync-
      // external-store). Nested paths resolve under pnpm's strict layout.
      optimizeDeps: {
        include: [
          '@tanstack/react-query',
          '@salla.sa/twilight-theme-engine > react-i18next',
          '@salla.sa/twilight-theme-engine > i18next',
          '@salla.sa/twilight-theme-engine > react-i18next > html-parse-stringify',
          '@salla.sa/twilight-theme-engine > react-i18next > html-parse-stringify > void-elements',
          '@salla.sa/twilight-theme-engine > react-i18next > use-sync-external-store',
        ],
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: { api: 'modern-compiler', silenceDeprecations: ['import'] } as any,
    },
  },
  build: {
    modulePreload: {
      resolveDependencies: (url: string, deps: string[]): string[] => {
        return deps.filter(
          (d: string) =>
            d.includes('vendor') ||
            d.includes('router') ||
            d.includes('main') ||
            d.includes('index') ||
            d.includes('shared-')
        );
      },
    },
    rollupOptions: {
      external: ['@salla.sa/twilight-components', '@salla.sa/twilight-components/dist/*'],
      output: {
        chunkFileNames: 'assets/[name]-[hash].js',
        manualChunks(id: string): string | undefined {
          // Kept apart so the entry, which only waits for the LCP image, imports nothing heavy.
          if (id.includes('vite/preload-helper')) {
            return 'preload-helper';
          }
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@tanstack/react-router/')) {
            return 'vendor-router';
          }
          if (id.includes('node_modules/@uidotdev/usehooks/')) {
            return 'vendor-hooks';
          }
          if (
            id.includes('/components/common/Breadcrumb') ||
            id.includes('/components/common/NoContent') ||
            id.includes('/components/common/Image') ||
            id.includes('/components/common/Link') ||
            id.includes('/components/common/CurrencySymbol')
          ) {
            return 'shared-common';
          }
          if (
            id.includes('/components/product/ProductCard') ||
            id.includes('/components/product/ProductDetails') ||
            id.includes('/components/product/ProductGallery') ||
            id.includes('/components/product/AddToCartForm')
          ) {
            return 'shared-product';
          }
          if (
            id.includes('/components/home/ProductsSlider') ||
            id.includes('/components/home/Testimonials') ||
            id.includes('/components/home/HomeComponentRenderer')
          ) {
            return 'shared-home';
          }
        },
      },
    },
  },
}));
