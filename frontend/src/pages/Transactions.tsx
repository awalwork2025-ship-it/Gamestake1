import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { transactionApi } from '../services/api';
import '../index.css';
import './Dashboard.css';

function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const data = await transactionApi.getTransactions(50, 0);
      setTransactions(data.transactions);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (cents: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(cents / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#28a745';
      case 'failed':
        return '#dc3545';
      case 'pending':
        return '#ffc107';
      default:
        return '#6c757d';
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
        <div className="card">
          <h2>Transaction History</h2>

          {loading && <p>Loading transactions...</p>}
          {error && <div className="error">{error}</div>}

          {!loading && !error && (
            <>
              {transactions.length === 0 ? (
                <p>No transactions yet.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ddd' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Date</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Provider</th>
                      <th style={{ padding: '10px', textAlign: 'right' }}>Amount</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Status</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}>
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '10px', textTransform: 'capitalize' }}>
                          {tx.paymentProvider}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right', fontWeight: 'bold' }}>
                          {formatAmount(tx.amountCents, tx.currency)}
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span
                            style={{
                              padding: '4px 8px',
                              borderRadius: '4px',
                              backgroundColor: getStatusColor(tx.status),
                              color: 'white',
                              fontSize: '12px',
                            }}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td style={{ padding: '10px', color: '#666' }}>
                          {tx.description || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default Transactions;
