import { Pool, PoolConfig } from 'pg';

/**
 * Database connection pool configuration
 * Using connection pooling to efficiently manage database connections
 * and prevent connection exhaustion under load
 */
const config: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

const pool = new Pool(config);

// Handle pool errors gracefully
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export default pool;
