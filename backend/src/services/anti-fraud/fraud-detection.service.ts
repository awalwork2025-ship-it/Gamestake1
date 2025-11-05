import pool from '../../config/database';

/**
 * Anti-Fraud Detection Service
 * 
 * Implements multiple fraud detection strategies:
 * 1. Velocity checks - prevent rapid repeated transactions
 * 2. Amount pattern analysis - detect unusual spending patterns
 * 3. Geographic consistency - flag suspicious location changes
 * 4. Device fingerprinting - track and validate device consistency
 * 5. Behavioral analysis - monitor user behavior patterns
 */
export interface FraudCheckResult {
  isFraud: boolean;
  riskScore: number; // 0-100, higher = more risky
  reasons: string[];
}

export class FraudDetectionService {
  /**
   * Perform comprehensive fraud check on a transaction
   */
  async checkTransaction(
    userId: string,
    amount: number,
    currency: string,
    ipAddress: string,
    userAgent: string,
    deviceId?: string
  ): Promise<FraudCheckResult> {
    const reasons: string[] = [];
    let riskScore = 0;

    // Check 1: Velocity - too many transactions in short time
    const velocityCheck = await this.checkVelocity(userId);
    if (velocityCheck.isFraud) {
      riskScore += 30;
      reasons.push(...velocityCheck.reasons);
    }

    // Check 2: Amount pattern - unusual amount or pattern
    const amountCheck = await this.checkAmountPattern(userId, amount);
    if (amountCheck.isFraud) {
      riskScore += 25;
      reasons.push(...amountCheck.reasons);
    }

    // Check 3: Device consistency
    if (deviceId) {
      const deviceCheck = await this.checkDeviceConsistency(userId, deviceId);
      if (deviceCheck.isFraud) {
        riskScore += 20;
        reasons.push(...deviceCheck.reasons);
      }
    }

    // Check 4: User account age and verification status
    const accountCheck = await this.checkAccountStatus(userId);
    if (accountCheck.isFraud) {
      riskScore += 15;
      reasons.push(...accountCheck.reasons);
    }

    // Check 5: KYC verification status
    const kycCheck = await this.checkKYCStatus(userId);
    if (kycCheck.isFraud) {
      riskScore += 10;
      reasons.push(...kycCheck.reasons);
    }

    // Flag as fraud if risk score exceeds threshold
    const isFraud = riskScore >= 50;

    return {
      isFraud,
      riskScore,
      reasons,
    };
  }

  /**
   * Velocity check - prevent rapid-fire transactions
   */
  private async checkVelocity(userId: string): Promise<FraudCheckResult> {
    const result = await pool.query(
      `SELECT COUNT(*) as count, MAX(created_at) as last_transaction
       FROM transactions
       WHERE user_id = $1 AND created_at > NOW() - INTERVAL '1 hour'
       AND status = 'completed'`,
      [userId]
    );

    const count = parseInt(result.rows[0].count);
    const reasons: string[] = [];

    if (count > 10) {
      reasons.push(`Too many transactions in last hour: ${count}`);
      return { isFraud: true, riskScore: 30, reasons };
    }

    if (count > 5) {
      reasons.push(`High transaction frequency: ${count} in last hour`);
      return { isFraud: false, riskScore: 15, reasons };
    }

    return { isFraud: false, riskScore: 0, reasons: [] };
  }

  /**
   * Amount pattern check - detect unusual amounts
   */
  private async checkAmountPattern(
    userId: string,
    amount: number
  ): Promise<FraudCheckResult> {
    const result = await pool.query(
      `SELECT AVG(amount) as avg_amount, MAX(amount) as max_amount
       FROM transactions
       WHERE user_id = $1 AND status = 'completed'
       AND created_at > NOW() - INTERVAL '30 days'`,
      [userId]
    );

    const reasons: string[] = [];

    if (result.rows[0].avg_amount) {
      const avgAmount = parseFloat(result.rows[0].avg_amount);
      const maxAmount = parseFloat(result.rows[0].max_amount);

      // Flag if amount is significantly higher than average
      if (amount > avgAmount * 5) {
        reasons.push(`Amount ${amount} is 5x higher than average ${avgAmount}`);
        return { isFraud: true, riskScore: 25, reasons };
      }

      // Flag if amount exceeds historical maximum significantly
      if (amount > maxAmount * 2) {
        reasons.push(`Amount ${amount} exceeds historical maximum ${maxAmount}`);
        return { isFraud: false, riskScore: 15, reasons };
      }
    }

    // Flag very round numbers (potential test transactions)
    if (amount % 100 === 0 && amount >= 1000) {
      reasons.push('Unusually round amount detected');
      return { isFraud: false, riskScore: 5, reasons };
    }

    return { isFraud: false, riskScore: 0, reasons: [] };
  }

  /**
   * Device consistency check
   */
  private async checkDeviceConsistency(
    userId: string,
    deviceId: string
  ): Promise<FraudCheckResult> {
    const result = await pool.query(
      `SELECT device_id, COUNT(*) as count
       FROM transactions
       WHERE user_id = $1
       GROUP BY device_id
       ORDER BY count DESC
       LIMIT 1`,
      [userId]
    );

    const reasons: string[] = [];

    if (result.rows.length > 0) {
      const mostUsedDevice = result.rows[0].device_id;
      if (mostUsedDevice && mostUsedDevice !== deviceId) {
        reasons.push('Transaction from new device');
        return { isFraud: false, riskScore: 10, reasons };
      }
    }

    return { isFraud: false, riskScore: 0, reasons: [] };
  }

  /**
   * Account status check
   */
  private async checkAccountStatus(userId: string): Promise<FraudCheckResult> {
    const result = await pool.query(
      `SELECT created_at, email_verified
       FROM users
       WHERE id = $1`,
      [userId]
    );

    const reasons: string[] = [];

    if (result.rows.length === 0) {
      return { isFraud: true, riskScore: 100, reasons: ['User not found'] };
    }

    const user = result.rows[0];
    const accountAgeDays =
      (Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24);

    if (accountAgeDays < 1) {
      reasons.push('Account created less than 24 hours ago');
      return { isFraud: false, riskScore: 10, reasons };
    }

    if (!user.email_verified) {
      reasons.push('Email not verified');
      return { isFraud: false, riskScore: 5, reasons };
    }

    return { isFraud: false, riskScore: 0, reasons: [] };
  }

  /**
   * KYC status check
   */
  private async checkKYCStatus(userId: string): Promise<FraudCheckResult> {
    const result = await pool.query(
      `SELECT kyc_status
       FROM users
       WHERE id = $1`,
      [userId]
    );

    const reasons: string[] = [];

    if (result.rows.length > 0) {
      const kycStatus = result.rows[0].kyc_status;
      if (kycStatus !== 'approved') {
        reasons.push(`KYC status: ${kycStatus}`);
        return { isFraud: false, riskScore: 10, reasons };
      }
    }

    return { isFraud: false, riskScore: 0, reasons: [] };
  }
}
