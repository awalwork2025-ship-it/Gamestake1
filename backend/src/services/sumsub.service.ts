import crypto from 'crypto';
import axios, { AxiosInstance } from 'axios';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { IdentityVerification } from '../entities/IdentityVerification';

/**
 * SumSub Identity Verification Service
 * 
 * Integration choices:
 * - REST API for KYC/AML verification
 * - HMAC signature for webhook verification (security best practice)
 * - Stores applicant IDs for future reference
 * - Handles webhook callbacks for status updates
 * 
 * SumSub provides:
 * - Document verification (passport, ID, driver's license)
 * - Liveness checks (selfie videos)
 * - AML screening
 * - PEP (Politically Exposed Persons) checks
 */
export class SumSubService {
  private axiosInstance: AxiosInstance;
  private readonly appToken: string;
  private readonly secretKey: string;
  private readonly baseUrl: string;

  constructor() {
    this.appToken = process.env.SUMSUB_APP_TOKEN || 'sumsub_app_token_placeholder';
    this.secretKey = process.env.SUMSUB_SECRET_KEY || 'sumsub_secret_key_placeholder';
    this.baseUrl = process.env.SUMSUB_BASE_URL || 'https://api.sumsub.com';

    if (this.appToken === 'sumsub_app_token_placeholder') {
      console.warn('⚠️  Using placeholder SumSub credentials. Set SUMSUB_APP_TOKEN and SUMSUB_SECRET_KEY.');
    }

    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'X-App-Token': this.appToken,
      },
    });
  }

  /**
   * Generate access token for SumSub SDK
   * Frontend uses this token to initialize SumSub widget
   */
  async generateAccessToken(user: User, levelName: string = 'basic-kyc-level'): Promise<string> {
    const userId = user.id;
    const externalUserId = `user_${userId}`;

    // Create applicant
    const applicant = await this.createApplicant(externalUserId, levelName);

    // Generate access token
    const token = this.createAccessToken(externalUserId, levelName);

    // Store verification record
    await this.createVerificationRecord(user, applicant.id);

    return token;
  }

  /**
   * Create applicant in SumSub
   */
  private async createApplicant(externalUserId: string, levelName: string): Promise<any> {
    const response = await this.axiosInstance.post(
      '/resources/applicants',
      {
        externalUserId,
        requiredIdDocs: {
          docSets: [
            {
              idDocSetType: 'IDENTITY',
              types: ['PASSPORT', 'ID_CARD', 'DRIVERS'],
            },
          ],
        },
      },
      {
        headers: {
          'X-App-Token': this.appToken,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  }

  /**
   * Create access token for SumSub SDK
   * Token is signed with HMAC for security
   */
  private createAccessToken(externalUserId: string, levelName: string): string {
    const timestamp = Math.floor(Date.now() / 1000);
    const payload = `${timestamp}.${externalUserId}.${levelName}`;
    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(payload)
      .digest('hex');

    return Buffer.from(`${payload}.${signature}`).toString('base64');
  }

  /**
   * Create verification record in database
   */
  private async createVerificationRecord(user: User, applicantId: string): Promise<IdentityVerification> {
    const verificationRepository = AppDataSource.getRepository(IdentityVerification);

    const verification = verificationRepository.create({
      user,
      userId: user.id,
      sumsubApplicantId: applicantId,
      status: 'initiated',
    });

    return await verificationRepository.save(verification);
  }

  /**
   * Handle SumSub webhook callback
   * SumSub sends webhooks when verification status changes
   */
  async handleWebhook(payload: any, signature: string): Promise<void> {
    // Verify webhook signature
    if (!signature) {
      throw new Error('Missing webhook signature');
    }
    if (!this.verifyWebhookSignature(payload, signature)) {
      throw new Error('Invalid webhook signature');
    }

    const verificationRepository = AppDataSource.getRepository(IdentityVerification);
    const userRepository = AppDataSource.getRepository(User);

    const applicantId = payload.applicantId;
    const verification = await verificationRepository.findOne({
      where: { sumsubApplicantId: applicantId },
      relations: ['user'],
    });

    if (!verification) {
      console.warn(`Verification not found for applicant ID: ${applicantId}`);
      return;
    }

    // Update verification status
    const reviewResult = payload.reviewResult;
    const reviewStatus = reviewResult?.reviewStatus;

    switch (reviewStatus) {
      case 'approved':
        verification.status = 'approved';
        verification.reviewResult = reviewResult;

        // Update user KYC status
        if (verification.user) {
          verification.user.kycStatus = 'verified';
          await userRepository.save(verification.user);
        }
        break;

      case 'rejected':
        verification.status = 'rejected';
        verification.reviewResult = reviewResult;
        verification.rejectionReason = reviewResult?.rejectLabels?.join(', ') || 'Unknown reason';

        // Update user KYC status
        if (verification.user) {
          verification.user.kycStatus = 'rejected';
          await userRepository.save(verification.user);
        }
        break;

      case 'pending':
        verification.status = 'pending';
        verification.reviewResult = reviewResult;
        break;

      default:
        console.log(`Unhandled review status: ${reviewStatus}`);
    }

    await verificationRepository.save(verification);
  }

  /**
   * Verify webhook signature using HMAC
   * Critical security check - ensures webhook is from SumSub
   */
  private verifyWebhookSignature(payload: any, signature: string): boolean {
    const payloadString = JSON.stringify(payload);
    const computedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(payloadString)
      .digest('hex');

    return computedSignature === signature;
  }

  /**
   * Get verification status for a user
   */
  async getVerificationStatus(user: User): Promise<IdentityVerification | null> {
    const verificationRepository = AppDataSource.getRepository(IdentityVerification);

    return await verificationRepository.findOne({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
    });
  }
}
