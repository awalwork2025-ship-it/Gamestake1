import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial database schema migration
 * 
 * This creates all tables with proper indexes and constraints.
 * Run with: npm run migrate
 */
export class InitialSchema1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" varchar UNIQUE NOT NULL,
        "passwordHash" varchar NOT NULL,
        "firstName" varchar,
        "lastName" varchar,
        "kycStatus" varchar DEFAULT 'pending' CHECK ("kycStatus" IN ('pending', 'verified', 'rejected', 'suspended')),
        "status" varchar DEFAULT 'active' CHECK ("status" IN ('active', 'suspended', 'banned')),
        "stripeCustomerId" varchar,
        "paypalPayerId" varchar,
        "createdAt" timestamp DEFAULT now(),
        "updatedAt" timestamp DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_users_email" ON "users" ("email")`);

    // Transactions table
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "paymentProvider" varchar NOT NULL CHECK ("paymentProvider" IN ('stripe', 'paypal')),
        "amountCents" bigint NOT NULL,
        "currency" varchar NOT NULL,
        "status" varchar DEFAULT 'pending' CHECK ("status" IN ('pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled')),
        "externalTransactionId" varchar,
        "description" varchar,
        "metadata" jsonb,
        "createdAt" timestamp DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_transactions_user_created" ON "transactions" ("userId", "createdAt")`);

    // Identity Verifications table
    await queryRunner.query(`
      CREATE TABLE "identity_verifications" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "sumsubApplicantId" varchar UNIQUE NOT NULL,
        "status" varchar DEFAULT 'initiated' CHECK ("status" IN ('initiated', 'pending', 'approved', 'rejected', 'expired')),
        "reviewResult" jsonb,
        "rejectionReason" varchar,
        "createdAt" timestamp DEFAULT now(),
        "updatedAt" timestamp DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_identity_verifications_user_created" ON "identity_verifications" ("userId", "createdAt")`);

    // Fraud Events table
    await queryRunner.query(`
      CREATE TABLE "fraud_events" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid REFERENCES "users"("id") ON DELETE SET NULL,
        "severity" varchar NOT NULL CHECK ("severity" IN ('low', 'medium', 'high', 'critical')),
        "patternType" varchar NOT NULL,
        "description" text NOT NULL,
        "metadata" jsonb,
        "autoActioned" boolean DEFAULT false,
        "actionTaken" varchar,
        "createdAt" timestamp DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_fraud_events_user_created" ON "fraud_events" ("userId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "IDX_fraud_events_severity_created" ON "fraud_events" ("severity", "createdAt")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "fraud_events"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "identity_verifications"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "transactions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}
