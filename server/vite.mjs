import { mkdirSync } from 'node:fs';
import { handler } from './runs.mjs';
import { sqlite } from './sqlite.mjs';

export function leaderboard(root) {
  function install(server) {
    try {
      mkdirSync(root + '.pairlands', { recursive:true, mode:0o700 });
      const store = sqlite(root + '.pairlands/runs.sqlite');
      server.middlewares.use('/api/speedrun', handler(store));
      server.httpServer?.once('close', () => store.close());
    } catch (error) {
      console.error('Unable to open leaderboard', error);
      server.middlewares.use('/api/speedrun', (_,res) => {
        res.statusCode = 503;
        res.end('Leaderboard unavailable');
      });
    }
  }
  return { name:'pairlands-runs', configureServer:install, configurePreviewServer:install };
}
