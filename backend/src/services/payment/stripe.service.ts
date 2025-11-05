import Stripe from 'stripe';

/**
 * Stripe payment service
 * Handles all Stripe payment processing operations
 * 
 * Why Stripe:
 * - Industry-leading security and compliance (PCI DSS Level 1)
 * - Strong fraud detection built-in
 * - Excellent developer experience and documentation
 * - Supports multiple payment methods (cards, wallets, etc.)
 */
export class StripeService {
  private stripe: Stripe;

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey || secretKey.includes('placeholder')) {
      throw new Error('STRIPE_SECRET_KEY must be configured');
    }

    // Initialize Stripe with API version for consistency
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16',
    });
  }

  /**
   * Create a payment intent
   * Payment intents support 3D Secure and other authentication methods
   */
  async createPaymentIntent(
    amount: number,
    currency: string,
    metadata: Record<string, string>
  ): Promise<Stripe.PaymentIntent> {
    // Amount must be in smallest currency unit (cents for USD)
    const amountInCents = Math.round(amount * 100);

    return await this.stripe.paymentIntents.create({
      amount: amountInCents,
      currency: currency.toLowerCase(),
      metadata,
      // Enable automatic payment methods for better UX
      automatic_payment_methods: {
        enabled: true,
      },
    });
  }

  /**
   * Confirm a payment intent (after client-side confirmation)
   */
  async confirmPaymentIntent(
    paymentIntentId: string
  ): Promise<Stripe.PaymentIntent> {
    return await this.stripe.paymentIntents.confirm(paymentIntentId);
  }

  /**
   * Retrieve payment intent status
   */
  async getPaymentIntent(
    paymentIntentId: string
  ): Promise<Stripe.PaymentIntent> {
    return await this.stripe.paymentIntents.retrieve(paymentIntentId);
  }

  /**
   * Create a refund
   */
  async createRefund(
    paymentIntentId: string,
    amount?: number
  ): Promise<Stripe.Refund> {
    const params: Stripe.RefundCreateParams = {
      payment_intent: paymentIntentId,
    };

    if (amount) {
      params.amount = Math.round(amount * 100);
    }

    return await this.stripe.refunds.create(params);
  }
}
