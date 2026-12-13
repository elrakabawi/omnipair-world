// Start an isolated loopback instance. Browser checks never use the player's leaderboard.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import config from '../vite.config.mjs';
const server = await createServer({
  ...config,
  configFile: false,
  plugins: [{
    name: 'practice',
    configureServer(vite) {
      vite.middlewares.use('/api/speedrun', (req, res) => {
        res.setHeader('content-type', 'application/json');
        res.statusCode = req.method === 'GET' ? 200 : 403;
        res.end(JSON.stringify({ storage: 'Practice', scores: [] }));
      });
    },
  }],
  server: { ...config.server, port: 0, strictPort: false, hmr: false },
});
try {
  await server.listen();
  const root = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
  for (const name of ['pairlands-route-check', 'atlas-replay', 'current-controls', 'current-arenas']) {
    const url = name === 'pairlands-route-check' ? root + '?quality=low&nopad' : root;
    console.log('Checking', name);
    await new Promise((resolve, reject) => {
      const test = spawn(process.execPath, ['tools/' + name + '.mjs'], {
        stdio: 'inherit', env: { ...process.env, GAME_URL: url },
      });
      test.on('error', reject);
      test.on('close', code => code === 0 ? resolve() : reject(new Error(name + ' failed (' + code + ')')));
    });
  }
} finally {
  await server.close();
}
