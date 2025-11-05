import paypal from 'paypal-rest-sdk';

/**
 * PayPal payment service
 * Handles PayPal payment processing operations
 * 
 * Why PayPal:
 * - High user trust and adoption
 * - Alternative payment method for users without cards
 * - Built-in buyer protection
 */
export class PayPalService {
  constructor() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE || 'sandbox';

    if (!clientId || clientId.includes('placeholder')) {
      throw new Error('PAYPAL_CLIENT_ID must be configured');
    }

    if (!clientSecret || clientSecret.includes('placeholder')) {
      throw new Error('PAYPAL_CLIENT_SECRET must be configured');
    }

    // Configure PayPal SDK
    paypal.configure({
      mode: mode as 'sandbox' | 'live',
      client_id: clientId,
      client_secret: clientSecret,
    });
  }

  /**
   * Create a PayPal payment
   */
  async createPayment(
    amount: number,
    currency: string,
    description: string,
    returnUrl: string,
    cancelUrl: string
  ): Promise<{ paymentId: string; approvalUrl: string }> {
    return new Promise((resolve, reject) => {
      const payment = {
        intent: 'sale',
        payer: {
          payment_method: 'paypal',
        },
        redirect_urls: {
          return_url: returnUrl,
          cancel_url: cancelUrl,
        },
        transactions: [
          {
            amount: {
              total: amount.toFixed(2),
              currency: currency.toUpperCase(),
            },
            description,
          },
        ],
      };

      paypal.payment.create(payment, (error, payment) => {
        if (error) {
          reject(error);
          return;
        }

        if (!payment) {
          reject(new Error('Payment creation returned null'));
          return;
        }

        const approvalUrl = payment.links?.find(
          (link) => link.rel === 'approval_url'
        )?.href;

        if (!approvalUrl || !payment.id) {
          reject(new Error('Invalid payment response'));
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
   * Execute a PayPal payment after user approval
   */
  async executePayment(
    paymentId: string,
    payerId: string
  ): Promise<{ id: string; state: string }> {
    return new Promise((resolve, reject) => {
      paypal.payment.execute(
        paymentId,
        { payer_id: payerId },
        (error, payment) => {
          if (error) {
            reject(error);
            return;
          }

          if (!payment) {
            reject(new Error('Payment execution returned null'));
            return;
          }

          resolve({
            id: payment.id || '',
            state: payment.state || '',
          });
        }
      );
    });
  }

  /**
   * Get payment details
   */
  async getPayment(paymentId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      paypal.payment.get(paymentId, (error, payment) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(payment);
      });
    });
  }
}
