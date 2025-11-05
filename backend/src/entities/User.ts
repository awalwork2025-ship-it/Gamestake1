import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Transaction } from './Transaction';
import { IdentityVerification } from './IdentityVerification';

/**
 * User entity
 * 
 * Security choices:
 * - Passwords are hashed with bcrypt (see auth service)
 * - Email is indexed for fast lookups but kept separate from auth
 * - Status field allows soft-locking accounts (e.g., for fraud)
 * - KYC status tracks identity verification state
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  email: string;

  @Column()
  passwordHash: string; // Never store plain passwords

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({
    type: 'enum',
    enum: ['pending', 'verified', 'rejected', 'suspended'],
    default: 'pending',
  })
  kycStatus: 'pending' | 'verified' | 'rejected' | 'suspended';

  @Column({
    type: 'enum',
    enum: ['active', 'suspended', 'banned'],
    default: 'active',
  })
  status: 'active' | 'suspended' | 'banned';

  @Column({ nullable: true })
  stripeCustomerId: string; // Store Stripe customer ID for payment processing

  @Column({ nullable: true })
  paypalPayerId: string; // Store PayPal payer ID

  @OneToMany(() => Transaction, (transaction) => transaction.user)
  transactions: Transaction[];

  @OneToMany(() => IdentityVerification, (verification) => verification.user)
  identityVerifications: IdentityVerification[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
