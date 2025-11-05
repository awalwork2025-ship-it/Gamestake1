import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { paymentApi } from '../services/api';
import '../index.css';
import './Dashboard.css';

function Payment() {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('usd');
  const [provider, setProvider] = useState<'stripe' | 'paypal'>('stripe');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const stripe = useStripe();
  const elements = useElements();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleStripeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError('');

    try {
      const amountCents = Math.round(parseFloat(amount) * 100);

      // Create payment intent
      const { clientSecret: secret, paymentIntentId } = await paymentApi.createStripeIntent(
        amountCents,
        currency
      );
      setClientSecret(secret);

      // Confirm payment
      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        clientSecret: secret,
        confirmParams: {
          return_url: `${window.location.origin}/payment/success`,
        },
        redirect: 'if_required',
      });

      if (confirmError) {
        setError(confirmError.message || 'Payment failed');
      } else {
        setSuccess(true);
        setTimeout(() => {
          navigate('/transactions');
        }, 2000);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePayPalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const amountCents = Math.round(parseFloat(amount) * 100);
      const { approvalUrl } = await paymentApi.createPayPalPayment(amountCents, currency.toUpperCase());

      // Redirect to PayPal
      window.location.href = approvalUrl;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Payment failed');
      setLoading(false);
    }
  };

  const initializeStripe = async () => {
    if (!stripe || !elements) return;

    try {
      const amountCents = Math.round(parseFloat(amount) * 100);
      const { clientSecret: secret } = await paymentApi.createStripeIntent(amountCents, currency);
      setClientSecret(secret);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to initialize payment');
    }
  };

  return (
    <>
      <header className="header">
        <div className="header-content">
          <h1>Gamestake1</h1>
          <nav>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/payment">Make Payment</Link>
            <Link to="/kyc">KYC Verification</Link>
            <Link to="/transactions">Transactions</Link>
          </nav>
        </div>
      </header>

      <div className="container">
        <div className="card" style={{ maxWidth: '600px', margin: '20px auto' }}>
          <h2>Make a Payment</h2>

          {success && (
            <div className="success">
              Payment successful! Redirecting to transactions...
            </div>
          )}

          {error && <div className="error">{error}</div>}

          <form onSubmit={provider === 'stripe' ? handleStripeSubmit : handlePayPalSubmit}>
            <label>Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.50"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setClientSecret(null);
              }}
              required
            />

            <label>Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="usd">USD</option>
              <option value="eur">EUR</option>
              <option value="gbp">GBP</option>
            </select>

            <label>Payment Provider</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value as 'stripe' | 'paypal')}>
              <option value="stripe">Stripe</option>
              <option value="paypal">PayPal</option>
            </select>

            {provider === 'stripe' && (
              <>
                {!clientSecret && (
                  <button type="button" onClick={initializeStripe}>
                    Initialize Payment
                  </button>
                )}
                {clientSecret && (
                  <div style={{ marginTop: '20px' }}>
                    <PaymentElement />
                  </div>
                )}
              </>
            )}

            {provider === 'paypal' && (
              <p style={{ marginTop: '20px', color: '#666' }}>
                You will be redirected to PayPal to complete the payment.
              </p>
            )}

            <button
              type="submit"
              disabled={loading || (provider === 'stripe' && !clientSecret)}
              style={{ marginTop: '20px', width: '100%' }}
            >
              {loading ? 'Processing...' : provider === 'stripe' ? 'Pay with Stripe' : 'Pay with PayPal'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

export default Payment;
