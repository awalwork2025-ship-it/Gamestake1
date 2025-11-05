import pool from '../config/database';

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_method: 'stripe' | 'paypal';
  payment_provider_id: string; // Stripe payment intent ID or PayPal payment ID
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  fraud_check_score?: number;
  fraud_check_reasons?: string[];
  metadata?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export class TransactionModel {
  /**
   * Create a new transaction record
   */
  static async create(
    userId: string,
    amount: number,
    currency: string,
    paymentMethod: 'stripe' | 'paypal',
    paymentProviderId: string,
    fraudCheckScore?: number,
    fraudCheckReasons?: string[]
  ): Promise<Transaction> {
    const result = await pool.query(
      `INSERT INTO transactions 
       (user_id, amount, currency, payment_method, payment_provider_id, status, fraud_check_score, fraud_check_reasons)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7)
       RETURNING *`,
      [
        userId,
        amount,
        currency,
        paymentMethod,
        paymentProviderId,
        fraudCheckScore || null,
        fraudCheckReasons ? JSON.stringify(fraudCheckReasons) : null,
      ]
    );

    return result.rows[0];
  }

  /**
   * Update transaction status
   */
  static async updateStatus(
    transactionId: string,
    status: 'pending' | 'completed' | 'failed' | 'refunded'
  ): Promise<void> {
    await pool.query(
      `UPDATE transactions 
       SET status = $1, updated_at = NOW()
       WHERE id = $2`,
      [status, transactionId]
    );
  }

  /**
   * Find transaction by ID
   */
  static async findById(id: string): Promise<Transaction | null> {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE id = $1',
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Find transactions by user ID
   */
  static async findByUserId(userId: string): Promise<Transaction[]> {
    const result = await pool.query(
      `SELECT * FROM transactions 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Find transaction by payment provider ID
   */
  static async findByPaymentProviderId(
    paymentProviderId: string
  ): Promise<Transaction | null> {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE payment_provider_id = $1',
      [paymentProviderId]
    );

    return result.rows[0] || null;
  }
}
