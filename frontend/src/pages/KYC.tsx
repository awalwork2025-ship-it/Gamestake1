import { useState, useEffect } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import './KYC.css';

export default function KYC() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const response = await api.get('/kyc/status');
      setStatus(response.data);
    } catch (error) {
      console.error('Failed to check KYC status', error);
    }
  };

  const initializeKYC = async () => {
    setLoading(true);
    try {
      const response = await api.post('/kyc/init');
      setAccessToken(response.data.accessToken);
      toast.success('KYC verification initialized');
      
      // In a real app, you would integrate SumSub SDK here
      // For MVP, we'll show instructions
      toast.info('Please complete verification using SumSub SDK integration');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to initialize KYC');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kyc-page">
      <h1>KYC Verification</h1>
      
      <div className="kyc-card">
        <h2>Identity Verification</h2>
        
        {status && (
          <div className="status-info">
            <div className="info-row">
              <span>Status:</span>
              <span className={`status-badge status-${status.kycStatus || status.status}`}>
                {status.kycStatus || status.status || 'Not Started'}
              </span>
            </div>
            {status.reviewResult && (
              <div className="info-row">
                <span>Review Result:</span>
                <span>{status.reviewResult.reviewAnswer || 'Pending'}</span>
              </div>
            )}
          </div>
        )}

        {status?.kycStatus === 'approved' ? (
          <div className="success-message">
            <p>✓ Your identity has been verified and approved.</p>
          </div>
        ) : status?.kycStatus === 'rejected' ? (
          <div className="error-message">
            <p>✗ Your verification was rejected. Please contact support.</p>
          </div>
        ) : (
          <>
            {!accessToken ? (
              <div>
                <p>
                  Complete identity verification to enable payments and access all features.
                </p>
                <button
                  onClick={initializeKYC}
                  disabled={loading}
                  className="submit-btn"
                >
                  {loading ? 'Initializing...' : 'Start Verification'}
                </button>
              </div>
            ) : (
              <div className="verification-instructions">
                <h3>Verification Instructions</h3>
                <p>
                  To complete verification, integrate the SumSub SDK in your application.
                  The access token has been generated and is ready for use.
                </p>
                <p>
                  <strong>Access Token:</strong> {accessToken.substring(0, 20)}...
                </p>
                <p>
                  <small>
                    Note: This MVP includes the backend integration. Full SDK integration
                    requires adding SumSub React components.
                  </small>
                </p>
              </div>
            )}
          </>
        )}

        <button onClick={checkStatus} className="refresh-btn">
          Refresh Status
        </button>
      </div>
    </div>
  );
}
