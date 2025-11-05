import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { SumSubService } from '../services/sumsub.service';

const router = Router();
const sumsubService = new SumSubService();

/**
 * KYC/Identity Verification Routes
 * 
 * GET /kyc/token - Get SumSub access token for frontend SDK
 * GET /kyc/status - Get current verification status
 */

router.get(
  '/token',
  authenticate,
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      const accessToken = await sumsubService.generateAccessToken(user);

      res.json({
        accessToken,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/status',
  authenticate,
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      const verification = await sumsubService.getVerificationStatus(user);

      res.json({
        kycStatus: user.kycStatus,
        verification: verification
          ? {
              status: verification.status,
              createdAt: verification.createdAt,
              updatedAt: verification.updatedAt,
            }
          : null,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Webhook endpoint for SumSub callbacks
router.post(
  '/webhook',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const signature = req.headers['x-payload-digest'] as string;
      await sumsubService.handleWebhook(req.body, signature);
      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
