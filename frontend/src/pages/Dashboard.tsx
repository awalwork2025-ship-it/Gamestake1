import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import './Dashboard.css';

interface Transaction {
  id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/payments/transactions');
      setTransactions(response.data);
    } catch (error) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      
      <div className="user-info-card">
        <h2>Account Information</h2>
        <div className="info-row">
          <span>Email:</span>
          <span>{user?.email}</span>
        </div>
        <div className="info-row">
          <span>Name:</span>
          <span>{user?.firstName} {user?.lastName}</span>
        </div>
        <div className="info-row">
          <span>Email Verified:</span>
          <span>{user?.emailVerified ? 'Yes' : 'No'}</span>
        </div>
        <div className="info-row">
          <span>KYC Status:</span>
          <span className={`status-badge status-${user?.kycStatus}`}>
            {user?.kycStatus || 'pending'}
          </span>
        </div>
      </div>

      <div className="transactions-section">
        <h2>Recent Transactions</h2>
        {loading ? (
          <p>Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p>No transactions yet</p>
        ) : (
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td>
                    {tx.currency.toUpperCase()} {tx.amount.toFixed(2)}
                  </td>
                  <td>{tx.payment_method}</td>
                  <td>
                    <span className={`status-badge status-${tx.status}`}>
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
