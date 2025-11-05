import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { User } from './User';

/**
 * Identity Verification entity
 * 
 * Tracks SumSub KYC/AML verification attempts
 * 
 * Security considerations:
 * - Stores SumSub applicant ID for future reference
 * - Status reflects current verification state
 * - Review result contains detailed SumSub response
 * - User can have multiple verification attempts (e.g., if first fails)
 */
@Entity('identity_verifications')
@Index(['user', 'createdAt'])
export class IdentityVerification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.identityVerifications)
  user: User;

  @Column()
  userId: string;

  @Column({ unique: true })
  sumsubApplicantId: string; // SumSub's applicant identifier

  @Column({
    type: 'enum',
    enum: ['initiated', 'pending', 'approved', 'rejected', 'expired'],
    default: 'initiated',
  })
  status: 'initiated' | 'pending' | 'approved' | 'rejected' | 'expired';

  @Column({ type: 'jsonb', nullable: true })
  reviewResult: Record<string, any>; // Store SumSub review response

  @Column({ nullable: true })
  rejectionReason: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
