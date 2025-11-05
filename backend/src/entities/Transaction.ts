import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { User } from './User';

/**
 * Transaction entity
 * 
 * Design choices:
 * - Tracks all payment attempts (successful and failed)
 * - Payment provider and external ID for reconciliation
 * - Amount stored as integer (cents) to avoid floating-point errors
 * - Status enum ensures data integrity
 * - Indexed on user and createdAt for fast queries
 */
@Entity('transactions')
@Index(['user', 'createdAt'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.transactions)
  user: User;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: ['stripe', 'paypal'],
  })
  paymentProvider: 'stripe' | 'paypal';

  @Column({ type: 'bigint' })
  amountCents: number; // Store as cents to avoid floating-point precision issues

  @Column()
  currency: string; // ISO 4217 code (e.g., 'USD', 'EUR')

  @Column({
    type: 'enum',
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending',
  })
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled';

  @Column({ nullable: true })
  externalTransactionId: string; // Stripe charge ID or PayPal payment ID

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // Store additional provider-specific data

  @CreateDateColumn()
  createdAt: Date;
}
