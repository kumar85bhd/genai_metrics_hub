import pg from 'pg';
const { Pool } = pg;

// Use DATABASE_URL from environment variables
// Example: postgresql://user:password@localhost:5432/metrics_db
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // If no DATABASE_URL is provided, it will fallback to local defaults or fail gracefully
  // In a production app, you'd want stricter validation here
});

export default pool;

/**
 * Executes a query using the connection pool.
 */
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Database query error', error);
    throw error;
  }
}
