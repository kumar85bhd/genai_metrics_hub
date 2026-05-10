import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../../lib/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations() {
  console.log('--- Starting Database Migrations ---');
  
  // Ensure schema_migrations exists
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_id VARCHAR(255) PRIMARY KEY,
      description TEXT,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.join(__dirname, '../migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const { rows } = await query('SELECT migration_id FROM schema_migrations WHERE migration_id = $1', [file]);
    if (rows.length === 0) {
      console.log(`Running migration: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      
      try {
        await query('BEGIN');
        await query(sql);
        await query('INSERT INTO schema_migrations (migration_id, description) VALUES ($1, $2)', [file, `Applied ${file}`]);
        await query('COMMIT');
        console.log(`Successfully applied ${file}`);
      } catch (err: any) {
        await query('ROLLBACK');
        console.error(`Migration ${file} failed:`, err.message);
        process.exit(1);
      }
    } else {
      console.log(`Skipping already applied migration: ${file}`);
    }
  }

  console.log('--- Migrations Complete ---');
  process.exit(0);
}

runMigrations().catch(err => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
