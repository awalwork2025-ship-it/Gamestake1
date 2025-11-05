import express from 'express';
import { body } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { paymentLimiter } from '../middleware/rateLimiter';
import { StripeService } from '../services/payment/stripe.service';
import { PayPalService } from '../services/payment/paypal.service';
import { FraudDetectionService } from '../services/anti-fraud/fraud-detection.service';
import { TransactionModel } from '../models/transaction.model';

const router = express.Router();
const stripeService = new StripeService();
const paypalService = new PayPalService();
const fraudDetectionService = new FraudDetectionService();

/**
 * Create Stripe payment intent
 */
router.post(
  '/stripe/create-intent',
  authenticate,
  paymentLimiter,
  [
    body('amount').isFloat({ min: 0.01 }),
    body('currency').isIn(['usd', 'eur', 'gbp']),
  ],
  validate([
    body('amount').isFloat({ min: 0.01 }),
    body('currency').isIn(['usd', 'eur', 'gbp']),
  ]),
  async (req: AuthRequest, res) => {
    try {
      const { amount, currency } = req.body;
      const userId = req.userId!;
      const ipAddress = req.ip || req.socket.remoteAddress || '';
      const userAgent = req.headers['user-agent'] || '';

      // Perform fraud check
      const fraudCheck = await fraudDetectionService.checkTransaction(
        userId,
        amount,
        currency,
        ipAddress,
        userAgent
      );

      // Block transaction if fraud detected
      if (fraudCheck.isFraud) {
        return res.status(403).json({
          error: 'Transaction flagged for review',
          fraudCheck: {
            riskScore: fraudCheck.riskScore,
            reasons: fraudCheck.reasons,
          },
        });
      }

      // Create Stripe payment intent
      const paymentIntent = await stripeService.createPaymentIntent(
        amount,
        currency,
        {
          userId,
          fraudRiskScore: fraudCheck.riskScore.toString(),
        }
      );

      // Create transaction record
      const transaction = await TransactionModel.create(
        userId,
        amount,
        currency,
        'stripe',
        paymentIntent.id,
        fraudCheck.riskScore,
        fraudCheck.reasons
      );

      res.json({
        clientSecret: paymentIntent.client_secret,
        transactionId: transaction.id,
        fraudCheck: {
          riskScore: fraudCheck.riskScore,
          reasons: fraudCheck.reasons,
        },
      });
    } catch (error) {
      console.error('Stripe payment intent creation error:', error);
      res.status(500).json({ error: 'Failed to create payment intent' });
    }
  }
);

/**
 * Confirm Stripe payment
 */
router.post(
  '/stripe/confirm',
  authenticate,
  paymentLimiter,
  [body('paymentIntentId').notEmpty()],
  validate([body('paymentIntentId').notEmpty()]),
  async (req: AuthRequest, res) => {
    try {
      const { paymentIntentId } = req.body;

      // Retrieve payment intent to check status
      const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);

      // Find transaction
      const transaction = await TransactionModel.findByPaymentProviderId(
        paymentIntentId
      );

      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      // Update transaction status based on Stripe status
      if (paymentIntent.status === 'succeeded') {
        await TransactionModel.updateStatus(transaction.id, 'completed');
        res.json({ status: 'completed', transactionId: transaction.id });
      } else if (paymentIntent.status === 'requires_payment_method') {
        await TransactionModel.updateStatus(transaction.id, 'failed');
        res.json({ status: 'failed', transactionId: transaction.id });
      } else {
        res.json({ status: paymentIntent.status, transactionId: transaction.id });
      }
    } catch (error) {
      console.error('Stripe payment confirmation error:', error);
      res.status(500).json({ error: 'Failed to confirm payment' });
    }
  }
);

/**
 * Create PayPal payment
 */
router.post(
  '/paypal/create',
  authenticate,
  paymentLimiter,
  [
    body('amount').isFloat({ min: 0.01 }),
    body('currency').isIn(['USD', 'EUR', 'GBP']),
  ],
  validate([
    body('amount').isFloat({ min: 0.01 }),
    body('currency').isIn(['USD', 'EUR', 'GBP']),
  ]),
  async (req: AuthRequest, res) => {
    try {
      const { amount, currency } = req.body;
      const userId = req.userId!;
      const ipAddress = req.ip || req.socket.remoteAddress || '';
      const userAgent = req.headers['user-agent'] || '';

      // Perform fraud check
      const fraudCheck = await fraudDetectionService.checkTransaction(
        userId,
        amount,
        currency,
        ipAddress,
        userAgent
      );

      // Block transaction if fraud detected
      if (fraudCheck.isFraud) {
        return res.status(403).json({
          error: 'Transaction flagged for review',
          fraudCheck: {
            riskScore: fraudCheck.riskScore,
            reasons: fraudCheck.reasons,
          },
        });
      }

      // Create PayPal payment
      const returnUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/paypal/success`;
      const cancelUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/paypal/cancel`;

      const payment = await paypalService.createPayment(
        amount,
        currency,
        `Payment for user ${userId}`,
        returnUrl,
        cancelUrl
      );

      // Create transaction record
      const transaction = await TransactionModel.create(
        userId,
        amount,
        currency,
        'paypal',
        payment.paymentId,
        fraudCheck.riskScore,
        fraudCheck.reasons
      );

      res.json({
        paymentId: payment.paymentId,
        approvalUrl: payment.approvalUrl,
        transactionId: transaction.id,
        fraudCheck: {
          riskScore: fraudCheck.riskScore,
          reasons: fraudCheck.reasons,
        },
      });
    } catch (error) {
      console.error('PayPal payment creation error:', error);
      res.status(500).json({ error: 'Failed to create PayPal payment' });
    }
  }
);

/**
 * Execute PayPal payment
 */
router.post(
  '/paypal/execute',
  authenticate,
  paymentLimiter,
  [
    body('paymentId').notEmpty(),
    body('payerId').notEmpty(),
  ],
  validate([
    body('paymentId').notEmpty(),
    body('payerId').notEmpty(),
  ]),
  async (req: AuthRequest, res) => {
    try {
      const { paymentId, payerId } = req.body;

      // Execute PayPal payment
      const result = await paypalService.executePayment(paymentId, payerId);

      // Find transaction
      const transaction = await TransactionModel.findByPaymentProviderId(
        paymentId
      );

      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      // Update transaction status
      if (result.state === 'approved') {
        await TransactionModel.updateStatus(transaction.id, 'completed');
        res.json({ status: 'completed', transactionId: transaction.id });
      } else {
        await TransactionModel.updateStatus(transaction.id, 'failed');
        res.json({ status: 'failed', transactionId: transaction.id });
      }
    } catch (error) {
      console.error('PayPal payment execution error:', error);
      res.status(500).json({ error: 'Failed to execute PayPal payment' });
    }
  }
);

/**
 * Get user transactions
 */
router.get('/transactions', authenticate, async (req: AuthRequest, res) => {
  try {
    const transactions = await TransactionModel.findByUserId(req.userId!);
    res.json(transactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

export default router;
