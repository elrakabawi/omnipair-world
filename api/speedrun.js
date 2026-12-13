import { handler } from '../server/runs.mjs';

async function redis(...command) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!url || !token) throw Error('Redis unavailable');
  const response = await fetch(url, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(command), signal: AbortSignal.timeout(5000),
  });
  const { result, error } = await response.json();
  if (!response.ok || error || result === undefined) throw Error('Redis unavailable');
  return result;
}

const key = token => '{pairlands}:run:' + token;
const board = '{pairlands}:times';
// Compare and replace atomically, including nickname edits to the sorted set.
const update = `
  if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
  if ARGV[3] ~= '' then redis.call('ZREM',KEYS[2],ARGV[3]) end
  if ARGV[4] ~= '' then redis.call('ZADD',KEYS[2],ARGV[5],ARGV[4]) end
  redis.call('SET',KEYS[1],ARGV[2])
  return 1`;

export default handler({
  storage: 'Shared server',
  create: (token, run) => redis('SET', key(token), JSON.stringify(run)),
  async get(token) { return JSON.parse(await redis('GET', key(token))); },
  replace: (token, old, run) => redis('EVAL', update, 2, key(token), board,
    JSON.stringify(old), JSON.stringify(run), JSON.stringify(old.score) ?? '',
    JSON.stringify(run.score) ?? '', run.score?.elapsed ?? 0),
  async top() { return (await redis('ZRANGE', board, 0, 9)).map(row => JSON.parse(row)); },
});
