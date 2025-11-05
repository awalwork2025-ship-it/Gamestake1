import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

/**
 * Authentication Service
 * 
 * Security choices:
 * - bcrypt with 10 rounds (good balance of security and performance)
 * - JWT tokens with expiration for stateless auth
 * - Separate password hashing to prevent timing attacks
 */
export class AuthService {
  private readonly SALT_ROUNDS = 10;
  private readonly JWT_SECRET = process.env.JWT_SECRET || 'change_me_in_production';
  private readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

  /**
   * Hash password using bcrypt
   * Never store plain passwords - always hash them
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Verify password against hash
   * Uses constant-time comparison to prevent timing attacks
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate JWT token for authenticated user
   * Token includes minimal user info (ID and email) to keep it small
   */
  generateToken(user: User): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
      },
      this.JWT_SECRET,
      {
        expiresIn: this.JWT_EXPIRES_IN,
      }
    );
  }

  /**
   * Verify and decode JWT token
   * Throws error if token is invalid or expired
   */
  verifyToken(token: string): { id: string; email: string } {
    return jwt.verify(token, this.JWT_SECRET) as { id: string; email: string };
  }

  /**
   * Register a new user
   * Returns user without password hash
   */
  async register(email: string, password: string, firstName?: string, lastName?: string): Promise<User> {
    const userRepository = AppDataSource.getRepository(User);

    // Check if user already exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Hash password before storing
    const passwordHash = await this.hashPassword(password);

    // Create user
    const user = userRepository.create({
      email,
      passwordHash,
      firstName,
      lastName,
      kycStatus: 'pending',
      status: 'active',
    });

    return await userRepository.save(user);
  }

  /**
   * Authenticate user and return token
   */
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const userRepository = AppDataSource.getRepository(User);

    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if account is suspended or banned
    if (user.status !== 'active') {
      throw new Error('Account is not active');
    }

    // Verify password
    const isValid = await this.verifyPassword(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = this.generateToken(user);

    return { user, token };
  }
}
