import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_SETTINGS, VALIDATION_SEED_BATCHES } from '../src/engine/defaults.ts';
import type { AppSettings, ExperimentalBatch } from '../src/engine/types.ts';

/**
 * Persistent SQLite Repository Layer (designed for seamless PostgreSQL migration).
 * All SQL queries use strict positional parameter binding.
 */

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'bioprocess.sqlite');

let dbInstance: DatabaseSync | null = null;

function initDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // PostgreSQL-portable relational schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      batch_code TEXT NOT NULL,
      title TEXT NOT NULL,
      experiment_date TEXT NOT NULL,
      operator TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      notes TEXT NOT NULL DEFAULT '',
      feedstock_json TEXT NOT NULL,
      reagents_json TEXT NOT NULL,
      product_json TEXT NOT NULL,
      operating_conditions_json TEXT NOT NULL,
      quality_measurements_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_batches_code ON batches(batch_code);
    CREATE INDEX IF NOT EXISTS idx_batches_date ON batches(experiment_date);

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calculation_snapshots (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      computed_at TEXT NOT NULL,
      volumetric_recovery_pct REAL,
      apparent_mass_recovery_pct REAL,
      mass_balance_closure_pct REAL,
      alcohol_to_oil_molar_ratio REAL,
      catalyst_loading_wt_pct REAL,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
    );
  `);

  // Seed default settings if absent
  const existingSettings = db
    .prepare('SELECT value_json FROM app_settings WHERE key = ?')
    .get('global_settings') as { value_json: string } | undefined;

  if (!existingSettings) {
    db.prepare(
      'INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
    ).run('global_settings', JSON.stringify(DEFAULT_SETTINGS), new Date().toISOString());
  }

  // Seed initial validation batches if database is empty
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM batches').get() as { cnt: number };
  if (!countRow || countRow.cnt === 0) {
    const insertStmt = db.prepare(`
      INSERT INTO batches (
        id, batch_code, title, experiment_date, operator, status, notes,
        feedstock_json, reagents_json, product_json, operating_conditions_json,
        quality_measurements_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const batch of VALIDATION_SEED_BATCHES) {
      insertStmt.run(
        batch.id,
        batch.batchCode,
        batch.title,
        batch.experimentDate,
        batch.operator,
        batch.status,
        batch.notes,
        JSON.stringify(batch.feedstock),
        JSON.stringify(batch.reagents),
        JSON.stringify(batch.product),
        JSON.stringify(batch.operatingConditions),
        JSON.stringify(batch.qualityMeasurements),
        batch.createdAt,
        batch.updatedAt
      );
    }
  }

  dbInstance = db;
  return db;
}

interface RawBatchRow {
  id: string;
  batch_code: string;
  title: string;
  experiment_date: string;
  operator: string;
  status: string;
  notes: string;
  feedstock_json: string;
  reagents_json: string;
  product_json: string;
  operating_conditions_json: string;
  quality_measurements_json: string;
  created_at: string;
  updated_at: string;
}

function mapRowToBatch(row: RawBatchRow): ExperimentalBatch {
  return {
    id: row.id,
    batchCode: row.batch_code,
    title: row.title,
    experimentDate: row.experiment_date,
    operator: row.operator,
    status: (row.status as ExperimentalBatch['status']) || 'draft',
    notes: row.notes,
    feedstock: JSON.parse(row.feedstock_json),
    reagents: JSON.parse(row.reagents_json),
    product: JSON.parse(row.product_json),
    operatingConditions: JSON.parse(row.operating_conditions_json),
    qualityMeasurements: JSON.parse(row.quality_measurements_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const dbRepository = {
  listBatches(): ExperimentalBatch[] {
    const db = initDb();
    const rows = db
      .prepare('SELECT * FROM batches ORDER BY experiment_date DESC, updated_at DESC')
      .all() as unknown as RawBatchRow[];
    return rows.map(mapRowToBatch);
  },

  getBatch(id: string): ExperimentalBatch | null {
    const db = initDb();
    const row = db
      .prepare('SELECT * FROM batches WHERE id = ?')
      .get(id) as unknown as RawBatchRow | undefined;
    return row ? mapRowToBatch(row) : null;
  },

  saveBatch(batch: ExperimentalBatch): ExperimentalBatch {
    const db = initDb();
    const now = new Date().toISOString();
    const record: ExperimentalBatch = {
      ...batch,
      createdAt: batch.createdAt || now,
      updatedAt: now,
    };

    const exists = db.prepare('SELECT id FROM batches WHERE id = ?').get(record.id);
    if (exists) {
      db.prepare(`
        UPDATE batches SET
          batch_code = ?,
          title = ?,
          experiment_date = ?,
          operator = ?,
          status = ?,
          notes = ?,
          feedstock_json = ?,
          reagents_json = ?,
          product_json = ?,
          operating_conditions_json = ?,
          quality_measurements_json = ?,
          updated_at = ?
        WHERE id = ?
      `).run(
        record.batchCode,
        record.title,
        record.experimentDate,
        record.operator,
        record.status,
        record.notes,
        JSON.stringify(record.feedstock),
        JSON.stringify(record.reagents),
        JSON.stringify(record.product),
        JSON.stringify(record.operatingConditions),
        JSON.stringify(record.qualityMeasurements),
        record.updatedAt,
        record.id
      );
    } else {
      db.prepare(`
        INSERT INTO batches (
          id, batch_code, title, experiment_date, operator, status, notes,
          feedstock_json, reagents_json, product_json, operating_conditions_json,
          quality_measurements_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        record.id,
        record.batchCode,
        record.title,
        record.experimentDate,
        record.operator,
        record.status,
        record.notes,
        JSON.stringify(record.feedstock),
        JSON.stringify(record.reagents),
        JSON.stringify(record.product),
        JSON.stringify(record.operatingConditions),
        JSON.stringify(record.qualityMeasurements),
        record.createdAt,
        record.updatedAt
      );
    }

    return record;
  },

  deleteBatch(id: string): boolean {
    const db = initDb();
    const result = db.prepare('DELETE FROM batches WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  },

  getSettings(): AppSettings {
    const db = initDb();
    const row = db
      .prepare('SELECT value_json FROM app_settings WHERE key = ?')
      .get('global_settings') as { value_json: string } | undefined;
    if (!row) return DEFAULT_SETTINGS;
    try {
      const parsed = JSON.parse(row.value_json);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        emissionFactors: {
          ...DEFAULT_SETTINGS.emissionFactors,
          ...(parsed.emissionFactors || {}),
        },
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings: AppSettings): AppSettings {
    const db = initDb();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run('global_settings', JSON.stringify(settings), now);
    return settings;
  },

  recordCalculationSnapshot(
    batchId: string,
    metrics: {
      volumetricRecoveryPct: number;
      apparentMassRecoveryPct: number;
      massBalanceClosurePct: number;
      alcoholToOilMolarRatio: number | null;
      catalystLoadingWtPct: number;
    }
  ): void {
    const db = initDb();
    const exists = db.prepare('SELECT id FROM batches WHERE id = ?').get(batchId);
    if (!exists) return;
    const snapId = `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    db.prepare(`
      INSERT INTO calculation_snapshots (
        id, batch_id, computed_at, volumetric_recovery_pct, apparent_mass_recovery_pct,
        mass_balance_closure_pct, alcohol_to_oil_molar_ratio, catalyst_loading_wt_pct
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      snapId,
      batchId,
      new Date().toISOString(),
      metrics.volumetricRecoveryPct,
      metrics.apparentMassRecoveryPct,
      metrics.massBalanceClosurePct,
      metrics.alcoholToOilMolarRatio,
      metrics.catalystLoadingWtPct
    );
  },
};
