import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Transaction } from '../entities/Transaction';
import { FraudEvent } from '../entities/FraudEvent';
import { getRedisClient } from '../config/redis';

/**
 * Fraud Detection Service
 * 
 * Anti-fraud strategies implemented:
 * 1. Rate limiting (via Redis)
 * 2. Velocity checks (multiple transactions in short time)
 * 3. Amount anomaly detection (unusually large amounts)
 * 4. Failed payment pattern detection
 * 5. KYC status verification before large transactions
 * 
 * Design choices:
 * - Multiple layers of defense (defense in depth)
 * - Redis for fast counter-based checks
 * - Database for audit trail
 * - Automatic actions for high-severity events
 */
export class FraudService {
  /**
   * Check if transaction should be allowed
   * Returns { allowed: boolean, reason?: string }
   */
  async checkTransaction(
    user: User,
    amountCents: number,
    metadata: { ip?: string; userAgent?: string } = {}
  ): Promise<{ allowed: boolean; reason?: string; severity?: FraudEvent['severity'] }> {
    // Check 1: KYC status for large transactions
    const amountDollars = amountCents / 100;
    if (amountDollars > 1000 && user.kycStatus !== 'verified') {
      await this.recordFraudEvent(user, 'high', 'kyc_mismatch', {
        message: 'Large transaction attempted without verified KYC',
        amount: amountDollars,
        kycStatus: user.kycStatus,
      });
      return {
        allowed: false,
        reason: 'KYC verification required for transactions over $1000',
        severity: 'high',
      };
    }

    // Check 2: Velocity check (too many transactions in short time)
    const velocityCheck = await this.checkVelocity(user.id, amountCents);
    if (!velocityCheck.allowed) {
      await this.recordFraudEvent(user, velocityCheck.severity || 'medium', 'velocity_check', {
        message: velocityCheck.reason,
        amount: amountDollars,
        ...metadata,
      });
      return velocityCheck;
    }

    // Check 3: Suspicious amount patterns
    const amountCheck = this.checkAmount(amountCents);
    if (!amountCheck.allowed) {
      await this.recordFraudEvent(user, amountCheck.severity || 'medium', 'suspicious_amount', {
        message: amountCheck.reason,
        amount: amountDollars,
        ...metadata,
      });
      return amountCheck;
    }

    // Check 4: Recent failed payments
    const failedPaymentCheck = await this.checkFailedPayments(user.id);
    if (!failedPaymentCheck.allowed) {
      await this.recordFraudEvent(user, failedPaymentCheck.severity || 'low', 'multiple_failed_payments', {
        message: failedPaymentCheck.reason,
        ...metadata,
      });
      return failedPaymentCheck;
    }

    return { allowed: true };
  }

  /**
   * Velocity check: Prevent too many transactions in short time
   * Uses Redis for fast counting
   */
  private async checkVelocity(
    userId: string,
    amountCents: number
  ): Promise<{ allowed: boolean; reason?: string; severity?: FraudEvent['severity'] }> {
    const redis = await getRedisClient();
    const now = Date.now();
    const windowMs = 60 * 60 * 1000; // 1 hour window
    const key = `velocity:${userId}:${Math.floor(now / windowMs)}`;

    // Increment counter
    const count = await redis.incr(key);
    await redis.expire(key, Math.ceil(windowMs / 1000)); // Expire after window

    // Check limits
    const amountDollars = amountCents / 100;
    const totalAmountKey = `velocity_amount:${userId}:${Math.floor(now / windowMs)}`;
    const totalAmount = await redis.incrBy(totalAmountKey, amountCents);
    await redis.expire(totalAmountKey, Math.ceil(windowMs / 1000));

    // Limits (configurable - these are examples)
    if (count > 10) {
      return {
        allowed: false,
        reason: `Too many transactions (${count}) in the last hour`,
        severity: 'high',
      };
    }

    if (totalAmount > 500000) {
      // $5000 in an hour
      return {
        allowed: false,
        reason: `Transaction volume too high ($${totalAmount / 100}) in the last hour`,
        severity: 'critical',
      };
    }

    return { allowed: true };
  }

  /**
   * Check for suspicious amounts
   * Detects round numbers, common fraud amounts, etc.
   */
  private checkAmount(amountCents: number): { allowed: boolean; reason?: string; severity?: FraudEvent['severity'] } {
    const amountDollars = amountCents / 100;

    // Check for unusually large amounts (configurable threshold)
    if (amountDollars > 10000) {
      return {
        allowed: true, // Allow but flag for manual review
        reason: `Large transaction amount: $${amountDollars}`,
        severity: 'medium',
      };
    }

    // Check for suspicious round numbers (common in fraud)
    if (amountDollars % 100 === 0 && amountDollars >= 1000) {
      return {
        allowed: true, // Allow but flag
        reason: `Round number transaction: $${amountDollars}`,
        severity: 'low',
      };
    }

    return { allowed: true };
  }

  /**
   * Check for pattern of failed payments
   * Multiple failures might indicate card testing or fraud
   */
  private async checkFailedPayments(
    userId: string
  ): Promise<{ allowed: boolean; reason?: string; severity?: FraudEvent['severity'] }> {
    const transactionRepository = AppDataSource.getRepository(Transaction);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    // Use QueryBuilder for proper date comparison
    const failedCount = await transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.status = :status', { status: 'failed' })
      .andWhere('transaction.createdAt >= :oneHourAgo', { oneHourAgo })
      .getCount();

    if (failedCount >= 5) {
      return {
        allowed: false,
        reason: `Too many failed payments (${failedCount}) in the last hour`,
        severity: 'high',
      };
    }

    return { allowed: true };
  }

  /**
   * Record fraud event in database
   * Creates audit trail and can trigger automatic actions
   */
  async recordFraudEvent(
    user: User | null,
    severity: FraudEvent['severity'],
    patternType: FraudEvent['patternType'],
    metadata: Record<string, any>
  ): Promise<FraudEvent> {
    const fraudEventRepository = AppDataSource.getRepository(FraudEvent);

    const fraudEvent = fraudEventRepository.create({
      user: user || undefined,
      userId: user?.id || null,
      severity,
      patternType,
      description: metadata.message || 'Fraud pattern detected',
      metadata,
      autoActioned: severity === 'critical', // Auto-action critical events
      actionTaken: severity === 'critical' ? 'transaction_blocked' : undefined,
    });

    const saved = await fraudEventRepository.save(fraudEvent);

    // Automatic actions for critical events
    if (severity === 'critical' && user) {
      await this.takeAutomaticAction(user, 'transaction_blocked');
    }

    return saved;
  }

  /**
   * Take automatic action based on fraud event
   * Can suspend account, block transaction, etc.
   */
  private async takeAutomaticAction(user: User, action: string): Promise<void> {
    const userRepository = AppDataSource.getRepository(User);

    switch (action) {
      case 'transaction_blocked':
        // Transaction is already blocked by checkTransaction
        // Could also suspend account for critical fraud
        if (user.status === 'active') {
          // Optionally suspend: user.status = 'suspended';
          // await userRepository.save(user);
        }
        break;

      case 'account_suspended':
        user.status = 'suspended';
        await userRepository.save(user);
        break;

      default:
        console.log(`Unknown automatic action: ${action}`);
    }
  }

  /**
   * Get fraud risk score for a user
   * Can be used for manual review prioritization
   */
  async getRiskScore(userId: string): Promise<number> {
    const fraudEventRepository = AppDataSource.getRepository(FraudEvent);
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Use QueryBuilder for proper date comparison
    const events = await fraudEventRepository
      .createQueryBuilder('fraudEvent')
      .where('fraudEvent.userId = :userId', { userId })
      .andWhere('fraudEvent.createdAt >= :oneWeekAgo', { oneWeekAgo })
      .getMany();

    // Simple scoring: weight by severity
    let score = 0;
    events.forEach((event) => {
      switch (event.severity) {
        case 'critical':
          score += 10;
          break;
        case 'high':
          score += 5;
          break;
        case 'medium':
          score += 2;
          break;
        case 'low':
          score += 1;
          break;
      }
    });

    return Math.min(score, 100); // Cap at 100
  }
}
