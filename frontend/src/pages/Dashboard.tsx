import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '../index.css';
import './Dashboard.css';

function Dashboard() {
  const { user, logout } = useAuth();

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
          <div className="user-info">
            <span>{user?.email}</span>
            <button onClick={logout}>Logout</button>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="card">
          <h2>Welcome, {user?.firstName || user?.email}!</h2>
          <p>Account Status: <strong>{user?.status}</strong></p>
          <p>KYC Status: <strong>{user?.kycStatus}</strong></p>

          {user?.kycStatus !== 'verified' && (
            <div className="card" style={{ marginTop: '20px', backgroundColor: '#fff3cd', border: '1px solid #ffc107' }}>
              <h3>⚠️ KYC Verification Required</h3>
              <p>To process payments over $1000, you need to complete KYC verification.</p>
              <Link to="/kyc">
                <button>Start KYC Verification</button>
              </Link>
            </div>
          )}

          <div style={{ marginTop: '30px' }}>
            <h3>Quick Actions</h3>
            <div style={{ display: 'flex', gap: '15px', marginTop: '15px' }}>
              <Link to="/payment">
                <button>Make Payment</button>
              </Link>
              <Link to="/transactions">
                <button style={{ backgroundColor: '#6c757d' }}>View Transactions</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
