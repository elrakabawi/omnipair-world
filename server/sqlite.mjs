import { DatabaseSync } from 'node:sqlite';

export function sqlite(file) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS runs(token TEXT PRIMARY KEY, data TEXT NOT NULL,
    elapsed INTEGER AS (json_extract(data,'$.score.elapsed')));
    CREATE INDEX IF NOT EXISTS fastest ON runs(elapsed) WHERE elapsed IS NOT NULL;`);
  return {
    storage: 'Local server',
    create(token, run) { db.prepare('INSERT INTO runs(token,data) VALUES(?,?)').run(token, JSON.stringify(run)); },
    get(token) { return JSON.parse(db.prepare('SELECT data FROM runs WHERE token=?').get(token)?.data ?? 'null'); },
    replace(token, old, run) {
      return db.prepare('UPDATE runs SET data=? WHERE token=? AND data=?')
        .run(JSON.stringify(run), token, JSON.stringify(old)).changes === 1;
    },
    top() {
      return db.prepare('SELECT data FROM runs WHERE elapsed IS NOT NULL ORDER BY elapsed,rowid LIMIT 10')
        .all().map(r => JSON.parse(r.data).score);
    },
    close() { db.close(); },
  };
}
