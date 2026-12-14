import { DatabaseSync } from 'node:sqlite'
import { Conflict, type Key, type Change, type Table, type Store } from './store'
export class LocalStore implements Store {
  db: DatabaseSync
  constructor(file: string) {
    this.db = new DatabaseSync(file)
    this.db.exec(
      'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS kv(t TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(t,id))',
    )
  }
  private get([t, id]: Key) {
    return (
      (this.db.prepare('SELECT body FROM kv WHERE t=? AND id=?').get(t, id)?.body as string | undefined) ??
      null
    )
  }
  async read(keys: Key[]) {
    this.db.exec('BEGIN')
    try {
      return keys.map((k) => this.get(k))
    } finally {
      this.db.exec('COMMIT')
    }
  }
  async list(t: Table) {
    return new Map(
      this.db
        .prepare('SELECT id,body FROM kv WHERE t=?')
        .all(t)
        .map((r) => [r.id as string, r.body as string]),
    )
  }
  async commit(changes: Change[]) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      for (const [t, k, expected, next] of changes) {
        if (this.get([t, k]) !== expected) throw new Conflict()
        if (next === null) this.db.prepare('DELETE FROM kv WHERE t=? AND id=?').run(t, k)
        else if (next !== undefined)
          this.db.prepare('INSERT OR REPLACE INTO kv(t,id,body) VALUES(?,?,?)').run(t, k, next)
      }
      this.db.exec('COMMIT')
    } catch (err) {
      this.db.exec('ROLLBACK')
      throw err
    }
  }
}
