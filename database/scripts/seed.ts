import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../../lib/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeeds() {
  console.log('--- Starting Database Seeds ---');
  
  const seedsDir = path.join(__dirname, '../seeds');
  // if it doesn't exist just exit
  if (!fs.existsSync(seedsDir)) {
      console.log('No seeds directory found. Skipping.');
      process.exit(0);
  }

  const files = fs.readdirSync(seedsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    console.log(`Running seed: ${file}`);
    const sql = fs.readFileSync(path.join(seedsDir, file), 'utf8');
    
    try {
      await query(sql);
      console.log(`Successfully applied ${file}`);
    } catch (err: any) {
      console.error(`Seed ${file} failed:`, err.message);
      process.exit(1);
    }
  }

  console.log('--- Seeding Complete ---');
  process.exit(0);
}

runSeeds().catch(err => {
  console.error('Fatal seeding error:', err);
  process.exit(1);
});
