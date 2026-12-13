# Pairlands timed runs

Use Node 24.9 or later and the preview directory. With dependencies installed, run

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5407 --strictPort
```

Open http://127.0.0.1:5407/. The preview defaults to 5407. Leave port 5406 to the original game. SQLite is built into Node and may print an experimental warning. The Vite middleware serves /api/speedrun and persists all finishes in .pairlands/runs.sqlite under the preview root. Keep that directory private and back it up before removing the preview or clearing temporary files. To move this preview, stop its server first and copy the hidden directory with it. A static file server alone cannot record runs.

Press T or click the clock to view the fastest ten runs. Every finish starts as Anonymous. Use Save name to change the current result before replay. New timed run requires a second press and replaces the campaign and gear. Existing server times stay intact.

The clock starts at game readiness. Server time continues through pauses and reloads. The browser holds a private run token and pending checkpoint alongside the game's save. A reload checks the server before retrying a pending chapter. If a request never reached the server, a retry counts the delay. Do not play one save in multiple tabs. A preexisting partial save without a matching run, a debug session or a browser under automation is practice only. Server failures never produce local scores. The board shows a server label and an error when unavailable.

Integration in src/coast/main.js uses startRun({journey, reset}) at readiness. The callback synchronously resets journey and adventure. Call advance() after every successful chapter, invalidate() before debug manipulation, and clear() after a separate manual save reset. Both replay and clear() remove the token and reload.

## Vercel later

Use this directory as the project root, Node 24, npm run build, and dist as the static output. Include api/speedrun.js and server/runs.mjs in the source project. Exclude .pairlands, .run-test-* and any local database backups from the upload. Keep /api/speedrun routed to the Node function. In Vercel project settings add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from a writable Upstash Redis database as server-only environment variables. Never use a VITE_ prefix. Use separate databases for preview and production. Redeploy after setting variables. GET /api/speedrun should return storage "Shared server" and a scores array. Missing configuration produces HTTP 503. SQLite data does not migrate automatically.

This is an informal leaderboard. The server enforces ordered chapters 1 through 7, at least one second between checkpoints, atomic single finish, and server timestamps. It cannot prove that a modified client solved the puzzles. Before public competition add independent gameplay validation, abuse limits and retention for abandoned runs. Nicknames are public and do not establish identity.

## Verification

```sh
node --test server/runs.test.mjs
node --test server/browser.test.mjs
```

The second command requires Chrome. It uses two fresh browser profiles and a disposable loopback fixture with simulated chapter events. Only the fixture omits the automated-browser practice guard. Neither suite writes to the preview database or contacts Upstash.
