import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

/**
 * SumSub KYC/Identity Verification Service
 * 
 * Why SumSub:
 * - Comprehensive KYC/AML compliance solutions
 * - Document verification and liveness checks
 * - Risk scoring and watchlist screening
 * - GDPR compliant and supports global regulations
 */
export class SumSubService {
  private client: AxiosInstance;
  private appToken: string;
  private secretKey: string;

  constructor() {
    this.appToken = process.env.SUMSUB_APP_TOKEN || '';
    this.secretKey = process.env.SUMSUB_SECRET_KEY || '';
    const baseURL = process.env.SUMSUB_BASE_URL || 'https://api.sumsub.com';

    if (!this.appToken || this.appToken.includes('placeholder')) {
      throw new Error('SUMSUB_APP_TOKEN must be configured');
    }

    if (!this.secretKey || this.secretKey.includes('placeholder')) {
      throw new Error('SUMSUB_SECRET_KEY must be configured');
    }

    this.client = axios.create({
      baseURL,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Generate authentication signature for SumSub API
   * Required for all authenticated requests
   */
  private generateSignature(timestamp: number, method: string, path: string, body?: string): string {
    const data = timestamp + method + path + (body || '');
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(data)
      .digest('hex');
  }

  /**
   * Create an applicant (user) in SumSub for KYC verification
   */
  async createApplicant(
    externalUserId: string,
    email: string,
    firstName: string,
    lastName: string
  ): Promise<{ id: string; applicantId: string }> {
    const path = '/resources/applicants';
    const timestamp = Math.floor(Date.now() / 1000);
    const body = JSON.stringify({
      externalUserId,
      email,
      requiredIdDocs: {
        docSets: [
          {
            idDocSetType: 'IDENTITY',
            types: ['PASSPORT', 'ID_CARD', 'DRIVERS'],
          },
        ],
      },
      info: {
        firstName,
        lastName,
      },
    });

    const signature = this.generateSignature(timestamp, 'POST', path, body);

    const response = await this.client.post(path, JSON.parse(body), {
      headers: {
        'X-App-Token': this.appToken,
        'X-App-Access-Sig': signature,
        'X-App-Access-Ts': timestamp.toString(),
      },
    });

    return {
      id: response.data.id,
      applicantId: response.data.id,
    };
  }

  /**
   * Generate access token for applicant to access SumSub SDK
   */
  async generateAccessToken(
    externalUserId: string,
    levelName: string = 'basic-kyc-level'
  ): Promise<{ token: string; userId: string }> {
    const path = `/resources/accessTokens?userId=${externalUserId}&ttlInSecs=600&levelName=${levelName}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.generateSignature(timestamp, 'POST', path);

    const response = await this.client.post(
      path,
      {},
      {
        headers: {
          'X-App-Token': this.appToken,
          'X-App-Access-Sig': signature,
          'X-App-Access-Ts': timestamp.toString(),
        },
      }
    );

    return {
      token: response.data.token,
      userId: response.data.userId,
    };
  }

  /**
   * Get applicant verification status
   */
  async getApplicantStatus(applicantId: string): Promise<{
    reviewStatus: string;
    reviewResult: {
      reviewAnswer: string;
      reviewRejectType?: string;
    };
  }> {
    const path = `/resources/applicants/${applicantId}/status`;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.generateSignature(timestamp, 'GET', path);

    const response = await this.client.get(path, {
      headers: {
        'X-App-Token': this.appToken,
        'X-App-Access-Sig': signature,
        'X-App-Access-Ts': timestamp.toString(),
      },
    });

    return {
      reviewStatus: response.data.reviewStatus,
      reviewResult: response.data.reviewResult,
    };
  }
}
