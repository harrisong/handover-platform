import path from 'path';

let dbInstance: any = null;

export async function initializeDb(dbPath?: string) {
  const dbFile = dbPath || path.join(process.cwd(), 'data', 'handover.db');
  const dbDir = path.dirname(dbFile);
  const fs = await import('fs');
  fs.mkdirSync(dbDir, { recursive: true });

  // SQLite is an optional local cache for development.
  // Patient data is stored in the Google Cloud Healthcare FHIR API.
  // The sqlite3 and sqlite packages are only needed for the local cache mode.
  try {
    const sqlite3 = (await import('sqlite3')).default;
    const { open } = await import('sqlite');
    dbInstance = await open({
      filename: dbFile,
      driver: sqlite3.Database,
    });
    await dbInstance.exec(`
      CREATE TABLE IF NOT EXISTS handover_cache (
        id TEXT PRIMARY KEY,
        facility_id INTEGER,
        template_id TEXT,
        patient_id TEXT,
        nurse_id INTEGER,
        shift_date DATE,
        shift_type TEXT,
        shift_time TIME,
        data_json TEXT,
        status TEXT DEFAULT 'draft',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch {
    // sqlite3 not installed — skip local cache, use FHIR only
    dbInstance = null;
  }

  return dbInstance;
}

export function getDb() {
  if (!dbInstance) {
    return null;
  }
  return dbInstance;
}

export async function closeDb() {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
  }
}
