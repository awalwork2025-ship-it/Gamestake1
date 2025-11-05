import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { SumSubService } from '../services/kyc/sumsub.service';
import { UserModel } from '../models/user.model';

const router = express.Router();
const sumsubService = new SumSubService();

/**
 * Initialize KYC verification process
 * Creates an applicant in SumSub and returns access token for SDK
 */
router.post(
  '/init',
  authenticate,
  apiLimiter,
  async (req: AuthRequest, res) => {
    try {
      const userId = req.userId!;

      // Get user details
      const user = await UserModel.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Create applicant in SumSub if not already created
      let applicantId = user.sumsub_applicant_id;
      if (!applicantId) {
        const applicant = await sumsubService.createApplicant(
          userId,
          user.email,
          user.first_name,
          user.last_name
        );
        applicantId = applicant.applicantId;

        // Update user with SumSub applicant ID
        await UserModel.updateKYCStatus(userId, 'pending', applicantId);
      }

      // Generate access token for SumSub SDK
      const accessToken = await sumsubService.generateAccessToken(userId);

      res.json({
        accessToken: accessToken.token,
        applicantId,
      });
    } catch (error) {
      console.error('KYC initialization error:', error);
      res.status(500).json({ error: 'Failed to initialize KYC verification' });
    }
  }
);

/**
 * Check KYC verification status
 */
router.get('/status', authenticate, apiLimiter, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    // Get user details
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.sumsub_applicant_id) {
      return res.json({
        status: 'not_started',
        kycStatus: user.kyc_status,
      });
    }

    // Get status from SumSub
    const status = await sumsubService.getApplicantStatus(
      user.sumsub_applicant_id
    );

    // Update user KYC status based on SumSub review
    if (status.reviewStatus === 'completed') {
      if (status.reviewResult.reviewAnswer === 'GREEN') {
        await UserModel.updateKYCStatus(userId, 'approved');
      } else {
        await UserModel.updateKYCStatus(userId, 'rejected');
      }
    }

    res.json({
      status: status.reviewStatus,
      reviewResult: status.reviewResult,
      kycStatus: user.kyc_status,
    });
  } catch (error) {
    console.error('KYC status check error:', error);
    res.status(500).json({ error: 'Failed to check KYC status' });
  }
});

export default router;
