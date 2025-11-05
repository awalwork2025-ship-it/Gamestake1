import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { kycApi } from '../services/api';
import '../index.css';
import './Dashboard.css';

function KYC() {
  const { user } = useAuth();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const data = await kycApi.getStatus();
      setStatus(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load KYC status');
    }
  };

  const handleStartVerification = async () => {
    setLoading(true);
    setError('');

    try {
      const { accessToken: token } = await kycApi.getToken();
      setAccessToken(token);

      // Initialize SumSub SDK
      // Note: In production, you would load the SumSub SDK script and initialize it
      // For MVP, we'll show instructions
      alert(
        'KYC Token generated. In production, this would initialize the SumSub verification widget. ' +
        'Please integrate SumSub Web SDK using the access token.'
      );
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start verification');
    } finally {
      setLoading(false);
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
        <div className="card" style={{ maxWidth: '800px', margin: '20px auto' }}>
          <h2>Identity Verification (KYC)</h2>

          <div style={{ marginBottom: '20px' }}>
            <p><strong>Current Status:</strong> {user?.kycStatus || 'pending'}</p>
            {status?.verification && (
              <div style={{ marginTop: '10px' }}>
                <p><strong>Verification Status:</strong> {status.verification.status}</p>
                <p><strong>Created:</strong> {new Date(status.verification.createdAt).toLocaleString()}</p>
              </div>
            )}
          </div>

          {error && <div className="error">{error}</div>}

          {user?.kycStatus === 'verified' ? (
            <div className="success">
              <h3>✅ Verification Complete</h3>
              <p>Your identity has been verified. You can now process payments over $1000.</p>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '20px' }}>
                <h3>Why Verify?</h3>
                <ul>
                  <li>Required for transactions over $1000</li>
                  <li>Complies with KYC/AML regulations</li>
                  <li>Helps prevent fraud</li>
                </ul>
              </div>

              {accessToken ? (
                <div className="card" style={{ backgroundColor: '#e7f3ff', padding: '20px' }}>
                  <h3>Verification Token Generated</h3>
                  <p>Access Token: {accessToken.substring(0, 50)}...</p>
                  <p style={{ marginTop: '15px', fontSize: '14px', color: '#666' }}>
                    <strong>Note:</strong> In production, integrate SumSub Web SDK to display the verification widget.
                    The SDK will use this access token to initialize the verification flow.
                  </p>
                </div>
              ) : (
                <button onClick={handleStartVerification} disabled={loading}>
                  {loading ? 'Loading...' : 'Start Verification'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default KYC;
