import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Export a consistent snapshot, including committed WAL data, stable IDs and revisions.
const directory = resolve(process.env.SU_QUAN_DATA_DIR || '.data');
const db = new DatabaseSync(resolve(directory, 'history.sqlite'), { readOnly: true });
const tableNames = ['entities', 'revisions', 'media', 'metadata'];
const sql = [];
const literal = value => {
  if (value === null) return 'NULL';
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (ArrayBuffer.isView(value)) return `X'${Buffer.from(value).toString('hex')}'`;
  return `'${String(value).replaceAll("'", "''")}'`;
};
db.exec('BEGIN');
try {
  for (const table of tableNames) {
    sql.push(db.prepare('SELECT sql FROM sqlite_master WHERE name=?').get(table).sql + ';');
  }
  sql.push('CREATE UNIQUE INDEX media_asset_key ON media(asset_key);',
    'ALTER TABLE media ADD COLUMN upload_key TEXT;',
    'CREATE UNIQUE INDEX media_upload_key ON media(upload_key);',
    'CREATE TABLE media_chunks (media_id INTEGER NOT NULL REFERENCES media(id), segment INTEGER NOT NULL, bytes BLOB NOT NULL, PRIMARY KEY(media_id,segment));',
    'CREATE TABLE admin_sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);',
    'CREATE TABLE login_attempts (address TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);',
    'CREATE INDEX revisions_entity_id ON revisions(entity_id,id);');
  const counts = {};
  for (const table of tableNames) {
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    counts[table] = rows.length;
    for (const row of rows) {
      const bytes = table === 'media' ? Buffer.from(row.bytes) : null;
      if (bytes) row.bytes = Buffer.alloc(0);
      const fields = Object.keys(row);
      const statement = `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(field => literal(row[field])).join(',')});`;
      if (Buffer.byteLength(statement) >= 100000) throw new Error(`${table} row ${row.id} exceeds D1 SQL statement limits`);
      sql.push(statement);
      if (bytes) for (let offset = 0; offset < bytes.length; offset += 40000) {
        sql.push(`INSERT INTO media_chunks VALUES (${row.id},${offset / 40000},${literal(bytes.subarray(offset, offset + 40000))});`);
      }
    }
  }
  db.exec('COMMIT');
  writeFileSync(resolve(directory, 'd1-import.sql'), sql.join('\n') + '\n');
  console.log('D1 snapshot exported:', counts);
} finally { db.close(); }
