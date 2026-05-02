/**
 * SQLite storage for trust score history.
 */

import Database from 'better-sqlite3';
import type { TrustScore, FileScore } from './types.js';

export class ScoreStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.init();
  }

  private init(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ref TEXT,
        score REAL NOT NULL,
        timestamp TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_scores_timestamp ON scores(timestamp);
      CREATE INDEX IF NOT EXISTS idx_scores_ref ON scores(ref);

      CREATE TABLE IF NOT EXISTS file_scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        score_id INTEGER NOT NULL,
        path TEXT NOT NULL,
        score REAL NOT NULL,
        signals TEXT NOT NULL,
        FOREIGN KEY (score_id) REFERENCES scores(id)
      );
      CREATE INDEX IF NOT EXISTS idx_file_scores_path ON file_scores(path);
    `);
  }

  save(trustScore: TrustScore): number {
    const insert = this.db.prepare(
      'INSERT INTO scores (ref, score, timestamp, data) VALUES (?, ?, ?, ?)'
    );
    const insertFile = this.db.prepare(
      'INSERT INTO file_scores (score_id, path, score, signals) VALUES (?, ?, ?, ?)'
    );

    const tx = this.db.transaction(() => {
      const result = insert.run(
        trustScore.ref ?? null,
        trustScore.score,
        trustScore.timestamp,
        JSON.stringify(trustScore)
      );
      const scoreId = result.lastInsertRowid as number;

      for (const file of trustScore.files) {
        insertFile.run(scoreId, file.path, file.score, JSON.stringify(file.signals));
      }

      return scoreId;
    });

    return tx();
  }

  getLatest(limit = 10): TrustScore[] {
    const rows = this.db.prepare(
      'SELECT data FROM scores ORDER BY timestamp DESC LIMIT ?'
    ).all(limit) as Array<{ data: string }>;

    return rows.map(r => JSON.parse(r.data) as TrustScore);
  }

  getByRef(ref: string): TrustScore | null {
    const row = this.db.prepare(
      'SELECT data FROM scores WHERE ref = ? ORDER BY timestamp DESC LIMIT 1'
    ).get(ref) as { data: string } | undefined;

    return row ? JSON.parse(row.data) as TrustScore : null;
  }

  getHistory(limit = 50): Array<{ ref: string | null; score: number; timestamp: string }> {
    return this.db.prepare(
      'SELECT ref, score, timestamp FROM scores ORDER BY timestamp DESC LIMIT ?'
    ).all(limit) as Array<{ ref: string | null; score: number; timestamp: string }>;
  }

  close(): void {
    this.db.close();
  }
}
