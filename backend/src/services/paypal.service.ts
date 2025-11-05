import paypal from 'paypal-rest-sdk';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Transaction } from '../entities/Transaction';

/**
 * PayPal Payment Service
 * 
 * Integration choices:
 * - PayPal REST SDK for Node.js (official SDK)
 * - Sandbox mode for development/testing
 * - Stores payer ID for future payments
 * - Handles both one-time and future payments
 */
export class PayPalService {
  constructor() {
    const clientId = process.env.PAYPAL_CLIENT_ID || 'paypal_client_id_placeholder';
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET || 'paypal_client_secret_placeholder';
    const mode = process.env.PAYPAL_MODE || 'sandbox'; // 'sandbox' or 'live'

    if (clientId === 'paypal_client_id_placeholder') {
      console.warn('⚠️  Using placeholder PayPal credentials. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.');
    }

    paypal.configure({
      mode, // 'sandbox' or 'live'
      client_id: clientId,
      client_secret: clientSecret,
    });
  }

  /**
   * Create a PayPal payment
   * Returns approval URL that user redirects to for authorization
   */
  async createPayment(
    user: User,
    amountCents: number,
    currency: string = 'USD',
    description?: string
  ): Promise<{ paymentId: string; approvalUrl: string }> {
    return new Promise((resolve, reject) => {
      const amount = (amountCents / 100).toFixed(2); // Convert cents to dollars

      const payment = {
        intent: 'sale',
        payer: {
          payment_method: 'paypal',
        },
        redirect_urls: {
          return_url: `${process.env.FRONTEND_URL}/payment/paypal/success`,
          cancel_url: `${process.env.FRONTEND_URL}/payment/paypal/cancel`,
        },
        transactions: [
          {
            amount: {
              total: amount,
              currency: currency.toUpperCase(),
            },
            description: description || 'Payment',
            custom: user.id, // Store user ID for webhook handling
          },
        ],
      };

      paypal.payment.create(payment, (error, payment) => {
        if (error) {
          reject(error);
          return;
        }

        // Find approval URL
        const approvalUrl = payment.links?.find((link) => link.rel === 'approval_url')?.href;
        if (!approvalUrl) {
          reject(new Error('No approval URL found'));
          return;
        }

        resolve({
          paymentId: payment.id,
          approvalUrl,
        });
      });
    });
  }

  /**
   * Execute PayPal payment after user approves
   * Called after user returns from PayPal approval page
   */
  async executePayment(paymentId: string, payerId: string, user: User): Promise<void> {
    return new Promise((resolve, reject) => {
      paypal.payment.execute(paymentId, { payer_id: payerId }, async (error, payment) => {
        if (error) {
          reject(error);
          return;
        }

        // Update user's PayPal payer ID if not set
        if (!user.paypalPayerId) {
          const userRepository = AppDataSource.getRepository(User);
          user.paypalPayerId = payerId;
          await userRepository.save(user);
        }

        // Record transaction
        await this.recordTransaction(user, payment, 'completed');

        resolve();
      });
    });
  }

  /**
   * Record transaction in database
   */
  async recordTransaction(
    user: User,
    payment: any,
    status: Transaction['status']
  ): Promise<Transaction> {
    const transactionRepository = AppDataSource.getRepository(Transaction);

    const transaction = payment.transactions?.[0];
    const amount = transaction?.amount;
    const amountCents = Math.round(parseFloat(amount?.total || '0') * 100);

    const dbTransaction = transactionRepository.create({
      user,
      userId: user.id,
      paymentProvider: 'paypal',
      amountCents,
      currency: amount?.currency || 'USD',
      status,
      externalTransactionId: payment.id,
      description: transaction?.description,
      metadata: {
        paymentId: payment.id,
        payerId: payment.payer?.payer_info?.payer_id,
        state: payment.state,
      },
    });

    return await transactionRepository.save(dbTransaction);
  }

  /**
   * Create a pending transaction record
   * Called when payment is created but not yet executed
   */
  async createPendingTransaction(
    user: User,
    paymentId: string,
    amountCents: number,
    currency: string
  ): Promise<Transaction> {
    const transactionRepository = AppDataSource.getRepository(Transaction);

    const transaction = transactionRepository.create({
      user,
      userId: user.id,
      paymentProvider: 'paypal',
      amountCents,
      currency,
      status: 'pending',
      externalTransactionId: paymentId,
    });

    return await transactionRepository.save(transaction);
  }
}
