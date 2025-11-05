/**
 * node-pg-migrate configuration
 * Uses DATABASE_URL environment variable directly
 */
require('dotenv').config();

module.exports = {
  databaseUrl: process.env.DATABASE_URL,
  migrationsTable: 'pgmigrations',
  dir: './migrations',
};
