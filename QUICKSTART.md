# Quick Start Guide

Get Gamestake1 running locally in 5 minutes.

## Prerequisites

- Docker Desktop installed and running
- Git

## Steps

1. **Clone and navigate:**
   ```bash
   git clone <repo-url>
   cd gamestake1
   ```

2. **Run setup script:**
   ```bash
   ./scripts/setup-local.sh
   ```

3. **Configure API keys:**
   
   Edit `backend/.env` and add your test/sandbox credentials:
   
   ```bash
   # Stripe (get from https://dashboard.stripe.com/test/apikeys)
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   
   # PayPal (get from https://developer.paypal.com/dashboard/applications/sandbox)
   PAYPAL_CLIENT_ID=...
   PAYPAL_CLIENT_SECRET=...
   PAYPAL_MODE=sandbox
   
   # SumSub (get from https://portal.sumsub.com/#/appSettings/integrations)
   SUMSUB_APP_TOKEN=...
   SUMSUB_SECRET_KEY=...
   ```

4. **Restart services:**
   ```bash
   docker-compose restart backend
   ```

5. **Access the app:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/health

## Testing the Flow

1. Register a new account at http://localhost:3000/register
2. Login and navigate to Dashboard
3. Start KYC verification (requires SumSub credentials)
4. Make a test payment using Stripe test card: `4242 4242 4242 4242`

## Troubleshooting

**Services won't start:**
- Check Docker is running: `docker info`
- Check ports 3000, 3001, 5432, 6379 are not in use

**Database connection errors:**
- Wait a few seconds for PostgreSQL to initialize
- Check logs: `docker-compose logs postgres`

**API errors:**
- Verify environment variables are set correctly
- Check backend logs: `docker-compose logs backend`

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Review [EXECUTIVE_SUMMARY.md](./EXECUTIVE_SUMMARY.md) for architecture overview
- Check [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for production deployment
