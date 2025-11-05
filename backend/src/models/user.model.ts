import pool from '../config/database';
import bcrypt from 'bcryptjs';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  email_verified: boolean;
  kyc_status: 'pending' | 'approved' | 'rejected';
  sumsub_applicant_id?: string;
  created_at: Date;
  updated_at: Date;
}

export class UserModel {
  /**
   * Create a new user
   */
  static async create(
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ): Promise<User> {
    // Hash password with bcrypt (10 rounds is a good balance of security and performance)
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, email_verified, kyc_status)
       VALUES ($1, $2, $3, $4, false, 'pending')
       RETURNING *`,
      [email, passwordHash, firstName, lastName]
    );

    return result.rows[0];
  }

  /**
   * Find user by email
   */
  static async findByEmail(email: string): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [
      email,
    ]);

    return result.rows[0] || null;
  }

  /**
   * Find user by ID
   */
  static async findById(id: string): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);

    return result.rows[0] || null;
  }

  /**
   * Verify password
   */
  static async verifyPassword(
    password: string,
    passwordHash: string
  ): Promise<boolean> {
    return await bcrypt.compare(password, passwordHash);
  }

  /**
   * Update KYC status
   */
  static async updateKYCStatus(
    userId: string,
    status: 'pending' | 'approved' | 'rejected',
    sumsubApplicantId?: string
  ): Promise<void> {
    await pool.query(
      `UPDATE users 
       SET kyc_status = $1, sumsub_applicant_id = $2, updated_at = NOW()
       WHERE id = $3`,
      [status, sumsubApplicantId || null, userId]
    );
  }

  /**
   * Mark email as verified
   */
  static async verifyEmail(userId: string): Promise<void> {
    await pool.query(
      `UPDATE users 
       SET email_verified = true, updated_at = NOW()
       WHERE id = $1`,
      [userId]
    );
  }
}
