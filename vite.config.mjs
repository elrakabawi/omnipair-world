// The block demo's build: index.html at the top of dist, every path relative, nothing from other hosts.
import { fileURLToPath } from 'node:url';

import { leaderboard } from './server/vite.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  root: here,
  plugins: [leaderboard(here)],
  server: {
    host: '127.0.0.1', port: 5407, strictPort: true,
    watch: { ignored: ['**/.pairlands/**', '**/.run-test-*/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.pairlands/**', '**/*.sqlite*'] },
  },
  base: './',
  publicDir: 'public',
  resolve: { alias: [{ find: /^patch-block$/, replacement: `${here}lib/patch-block.js` }] },
  build: {
    target: 'es2022',
    outDir: `${here}dist`,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 8000,
    // three's notice, and any other library's, into the release
    license: { fileName: 'THIRD-PARTY-NOTICES.md' },
  },
};
