import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { LORE_PODS } from '@ark/shared';
import { MIGRATIONS } from './migrations.js';

export type DB = Database.Database;

export function openDatabase(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL'); // concurrent readers + Litestream replication
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('temp_store = MEMORY');
  migrate(db);
  seed(db);
  return db;
}

function migrate(db: DB): void {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL) STRICT');
  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').pluck().all() as number[],
  );
  const record = db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)');
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    db.transaction(() => {
      db.exec(m.sql);
      record.run(m.version, m.name, Date.now());
    })();
  }
}

function seed(db: DB): void {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO pods (number, user_id, status, claimed_at) VALUES (?, NULL, ?, 0)",
  );
  db.transaction(() => {
    for (const [n, status] of Object.entries(LORE_PODS)) insert.run(Number(n), status);
  })();
}

export function audit(db: DB, actorId: string | null, action: string, meta?: Record<string, unknown>): void {
  db.prepare('INSERT INTO audit_log (actor_id, action, meta, created_at) VALUES (?, ?, ?, ?)').run(
    actorId,
    action,
    meta ? JSON.stringify(meta) : null,
    Date.now(),
  );
}
