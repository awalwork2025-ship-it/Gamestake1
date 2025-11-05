import Stripe from 'stripe';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Transaction } from '../entities/Transaction';

/**
 * Stripe Payment Service
 * 
 * Integration choices:
 * - Official Stripe SDK for type safety and webhook handling
 * - Create customers for each user to enable saved payment methods
 * - Store external IDs for reconciliation
 * - Handle webhooks asynchronously (see webhook handler)
 */
export class StripeService {
  private stripe: Stripe;

  constructor() {
    // Use test key in development, production key in production
    // Set STRIPE_SECRET_KEY environment variable
    const secretKey = process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder';
    
    if (secretKey === 'sk_test_placeholder') {
      console.warn('⚠️  Using placeholder Stripe key. Set STRIPE_SECRET_KEY environment variable.');
    }

    this.stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16', // Lock API version for stability
    });
  }

  /**
   * Create or retrieve Stripe customer for user
   * Reusing customers allows saved payment methods and better fraud tracking
   */
  async getOrCreateCustomer(user: User): Promise<string> {
    if (user.stripeCustomerId) {
      return user.stripeCustomerId;
    }

    const customer = await this.stripe.customers.create({
      email: user.email,
      name: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : undefined,
      metadata: {
        userId: user.id,
      },
    });

    // Update user with customer ID
    const userRepository = AppDataSource.getRepository(User);
    user.stripeCustomerId = customer.id;
    await userRepository.save(user);

    return customer.id;
  }

  /**
   * Create payment intent for a transaction
   * Payment intents are the modern Stripe way to handle payments
   */
  async createPaymentIntent(
    user: User,
    amountCents: number,
    currency: string = 'usd',
    description?: string
  ): Promise<Stripe.PaymentIntent> {
    const customerId = await this.getOrCreateCustomer(user);

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amountCents,
      currency: currency.toLowerCase(),
      customer: customerId,
      description,
      metadata: {
        userId: user.id,
      },
      // Enable automatic payment methods
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  }

  /**
   * Process a payment using a payment method ID
   * This is used after frontend collects payment method via Stripe Elements
   */
  async processPayment(
    user: User,
    paymentIntentId: string,
    paymentMethodId: string
  ): Promise<Stripe.PaymentIntent> {
    // Confirm the payment intent with the payment method
    const paymentIntent = await this.stripe.paymentIntents.confirm(paymentIntentId, {
      payment_method: paymentMethodId,
    });

    return paymentIntent;
  }

  /**
   * Create a transaction record in our database
   * Called after successful payment or when payment intent is created
   */
  async recordTransaction(
    user: User,
    paymentIntent: Stripe.PaymentIntent,
    status: Transaction['status']
  ): Promise<Transaction> {
    const transactionRepository = AppDataSource.getRepository(Transaction);

    const transaction = transactionRepository.create({
      user,
      userId: user.id,
      paymentProvider: 'stripe',
      amountCents: paymentIntent.amount,
      currency: paymentIntent.currency.toUpperCase(),
      status,
      externalTransactionId: paymentIntent.id,
      description: paymentIntent.description || undefined,
      metadata: {
        paymentIntentId: paymentIntent.id,
        customerId: paymentIntent.customer,
        paymentMethodId: paymentIntent.payment_method,
      },
    });

    return await transactionRepository.save(transaction);
  }

  /**
   * Handle Stripe webhook events
   * Webhooks provide reliable async updates about payment status
   */
  async handleWebhook(event: Stripe.Event): Promise<void> {
    const transactionRepository = AppDataSource.getRepository(Transaction);

    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const transaction = await transactionRepository.findOne({
          where: { externalTransactionId: paymentIntent.id },
        });

        if (transaction) {
          transaction.status = 'completed';
          await transactionRepository.save(transaction);
        }
        break;

      case 'payment_intent.payment_failed':
        const failedIntent = event.data.object as Stripe.PaymentIntent;
        const failedTransaction = await transactionRepository.findOne({
          where: { externalTransactionId: failedIntent.id },
        });

        if (failedTransaction) {
          failedTransaction.status = 'failed';
          await transactionRepository.save(failedTransaction);
        }
        break;

      // Handle other webhook types as needed
      default:
        console.log(`Unhandled webhook event type: ${event.type}`);
    }
  }

  /**
   * Verify webhook signature
   * Critical for security - ensures webhook is actually from Stripe
   */
  verifyWebhookSignature(payload: string | Buffer, signature: string): Stripe.Event {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder';
    
    if (webhookSecret === 'whsec_placeholder') {
      console.warn('⚠️  Using placeholder webhook secret. Set STRIPE_WEBHOOK_SECRET.');
    }

    try {
      return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err) {
      throw new Error('Invalid webhook signature');
    }
  }
}
