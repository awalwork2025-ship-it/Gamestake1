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
 * Fraud Event entity
 * 
 * Tracks suspicious activities and fraud detection events
 * 
 * Design rationale:
 * - Separate table allows analysis and ML training in future
 * - Severity helps prioritize manual review
 * - Auto-actioned flag shows if system took automatic action
 * - Pattern type helps identify fraud vectors
 */
@Entity('fraud_events')
@Index(['user', 'createdAt'])
@Index(['severity', 'createdAt'])
export class FraudEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { nullable: true })
  user: User | null; // Null if user not yet identified

  @Column({ nullable: true })
  userId: string | null;

  @Column({
    type: 'enum',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  severity: 'low' | 'medium' | 'high' | 'critical';

  @Column({
    type: 'enum',
    enum: [
      'rate_limit_exceeded',
      'suspicious_amount',
      'multiple_failed_payments',
      'velocity_check',
      'ip_mismatch',
      'device_fingerprint',
      'kyc_mismatch',
      'chargeback_pattern',
    ],
  })
  patternType: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // Store relevant context (IP, device, amounts, etc.)

  @Column({ default: false })
  autoActioned: boolean; // Whether system took automatic action

  @Column({ nullable: true })
  actionTaken: string; // Description of action (e.g., "transaction_blocked", "account_suspended")

  @CreateDateColumn()
  createdAt: Date;
}
