import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Transaction } from '../entities/Transaction';
import { IdentityVerification } from '../entities/IdentityVerification';
import { FraudEvent } from '../entities/FraudEvent';

/**
 * Database configuration using TypeORM
 * 
 * Choice: TypeORM provides excellent TypeScript support, migrations,
 * and relationship management for PostgreSQL. It's battle-tested and
 * integrates well with Express.
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: false, // Never use synchronize in production - use migrations
  logging: process.env.NODE_ENV === 'development',
  entities: [User, Transaction, IdentityVerification, FraudEvent],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: ['src/subscribers/**/*.ts'],
  // Connection pool settings
  extra: {
    max: 10, // Maximum number of connections
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
});
