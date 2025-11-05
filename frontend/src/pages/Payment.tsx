import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import './Payment.css';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface PaymentFormProps {
  onSuccess: () => void;
}

function StripePaymentForm({ onSuccess }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('usd');
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const createPaymentIntent = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/payments/stripe/create-intent', {
        amount: parseFloat(amount),
        currency,
      });

      if (response.data.fraudCheck?.riskScore >= 50) {
        toast.error('Transaction flagged for review. Please contact support.');
        return;
      }

      setClientSecret(response.data.clientSecret);
      toast.success('Payment form ready');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements || !clientSecret) {
      return;
    }

    setLoading(true);

    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        toast.error(submitError.message);
        setLoading(false);
        return;
      }

      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/payment/success`,
        },
        redirect: 'if_required',
      });

      if (error) {
        toast.error(error.message || 'Payment failed');
      } else if (paymentIntent?.status === 'succeeded') {
        toast.success('Payment successful!');
        onSuccess();
        setClientSecret(null);
        setAmount('');
      }
    } catch (error: any) {
      toast.error('Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (!clientSecret) {
    return (
      <div className="payment-form">
        <h2>Stripe Payment</h2>
        <div className="form-group">
          <label>Amount</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>
        <div className="form-group">
          <label>Currency</label>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="usd">USD</option>
            <option value="eur">EUR</option>
            <option value="gbp">GBP</option>
          </select>
        </div>
        <button
          type="button"
          onClick={createPaymentIntent}
          disabled={loading || !amount}
          className="submit-btn"
        >
          {loading ? 'Initializing...' : 'Continue to Payment'}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      <h2>Complete Payment</h2>
      <PaymentElement />
      <button type="submit" disabled={loading || !stripe} className="submit-btn">
        {loading ? 'Processing...' : 'Pay'}
      </button>
    </form>
  );
}

function PayPalPaymentForm({ onSuccess }: PaymentFormProps) {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/payments/paypal/create', {
        amount: parseFloat(amount),
        currency,
      });

      if (response.data.fraudCheck?.riskScore >= 50) {
        toast.error('Transaction flagged for review. Please contact support.');
        return;
      }

      // Redirect to PayPal approval URL
      window.location.href = response.data.approvalUrl;
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create PayPal payment');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      <h2>PayPal Payment</h2>
      <div className="form-group">
        <label>Amount</label>
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
        />
      </div>
      <div className="form-group">
        <label>Currency</label>
        <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </select>
      </div>
      <button type="submit" disabled={loading} className="submit-btn">
        {loading ? 'Processing...' : 'Pay with PayPal'}
      </button>
    </form>
  );
}

export default function Payment() {
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'paypal'>('stripe');

  const handleSuccess = () => {
    // Refresh transactions or show success message
    window.location.reload();
  };

  return (
    <div className="payment-page">
      <h1>Make a Payment</h1>
      
      <div className="payment-method-selector">
        <button
          className={paymentMethod === 'stripe' ? 'active' : ''}
          onClick={() => setPaymentMethod('stripe')}
        >
          Stripe
        </button>
        <button
          className={paymentMethod === 'paypal' ? 'active' : ''}
          onClick={() => setPaymentMethod('paypal')}
        >
          PayPal
        </button>
      </div>

      <div className="payment-container">
        {paymentMethod === 'stripe' ? (
          <Elements stripe={stripePromise}>
            <StripePaymentForm onSuccess={handleSuccess} />
          </Elements>
        ) : (
          <PayPalPaymentForm onSuccess={handleSuccess} />
        )}
      </div>
    </div>
  );
}
