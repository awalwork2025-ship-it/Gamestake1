import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware';
import { paymentLimiter } from '../middleware/rateLimiter.middleware';
import { StripeService } from '../services/stripe.service';
import { PayPalService } from '../services/paypal.service';
import { FraudService } from '../services/fraud.service';

const router = Router();
const stripeService = new StripeService();
const paypalService = new PayPalService();
const fraudService = new FraudService();

/**
 * Payment Routes
 * 
 * All routes require authentication and are rate-limited
 */

// Stripe routes
router.post(
  '/stripe/create-intent',
  authenticate,
  paymentLimiter,
  [
    body('amountCents').isInt({ min: 50 }), // Minimum $0.50
    body('currency').optional().isLength({ min: 3, max: 3 }),
    body('description').optional().trim(),
  ],
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { amountCents, currency = 'usd', description } = req.body;
      const user = req.user;

      // Fraud check before creating payment intent
      const fraudCheck = await fraudService.checkTransaction(user, amountCents, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });

      if (!fraudCheck.allowed) {
        return res.status(403).json({
          error: 'Transaction blocked',
          reason: fraudCheck.reason,
        });
      }

      const paymentIntent = await stripeService.createPaymentIntent(
        user,
        amountCents,
        currency,
        description
      );

      // Create pending transaction
      await stripeService.recordTransaction(user, paymentIntent, 'pending');

      res.json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/stripe/confirm',
  authenticate,
  paymentLimiter,
  [
    body('paymentIntentId').notEmpty(),
    body('paymentMethodId').notEmpty(),
  ],
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { paymentIntentId, paymentMethodId } = req.body;
      const user = req.user;

      const paymentIntent = await stripeService.processPayment(user, paymentIntentId, paymentMethodId);

      // Update transaction status
      await stripeService.recordTransaction(user, paymentIntent, paymentIntent.status as any);

      res.json({
        status: paymentIntent.status,
        transactionId: paymentIntent.id,
      });
    } catch (error) {
      next(error);
    }
  }
);

// PayPal routes
router.post(
  '/paypal/create',
  authenticate,
  paymentLimiter,
  [
    body('amountCents').isInt({ min: 50 }),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    body('description').optional().trim(),
  ],
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req).array();
      if (errors.length > 0) {
        return res.status(400).json({ errors });
      }

      const { amountCents, currency = 'USD', description } = req.body;
      const user = req.user;

      // Fraud check
      const fraudCheck = await fraudService.checkTransaction(user, amountCents, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });

      if (!fraudCheck.allowed) {
        return res.status(403).json({
          error: 'Transaction blocked',
          reason: fraudCheck.reason,
        });
      }

      const { paymentId, approvalUrl } = await paypalService.createPayment(
        user,
        amountCents,
        currency,
        description
      );

      // Create pending transaction
      await paypalService.createPendingTransaction(user, paymentId, amountCents, currency);

      res.json({
        paymentId,
        approvalUrl,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/paypal/execute',
  authenticate,
  paymentLimiter,
  [
    body('paymentId').notEmpty(),
    body('payerId').notEmpty(),
  ],
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { paymentId, payerId } = req.body;
      const user = req.user;

      await paypalService.executePayment(paymentId, payerId, user);

      res.json({
        success: true,
        paymentId,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Webhook routes (no auth, verified via signatures)
// Note: Stripe webhooks require raw body - configure in index.ts
// This route should NOT use rate limiting or JSON body parser
router.post(
  '/stripe/webhook',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const signature = req.headers['stripe-signature'] as string;
      if (!signature) {
        return res.status(400).json({ error: 'Missing signature' });
      }
      // req.body should be raw buffer when configured correctly in index.ts
      const event = stripeService.verifyWebhookSignature(req.body, signature);
      await stripeService.handleWebhook(event);
      res.json({ received: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(400).json({ error: 'Webhook verification failed' });
    }
  }
);

export default router;
