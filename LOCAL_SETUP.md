# How to Run Locally (Mac zsh)

This guide will help you get the entire Gamestake1 stack running from scratch on macOS.

## Prerequisites

1. **Docker Desktop** - Install from [docker.com](https://www.docker.com/products/docker-desktop/)
2. **Node.js 20+** - Install via Homebrew: `brew install node@20`
3. **Git** - Usually pre-installed, or `brew install git`

## Step 1: Clone and Navigate

```bash
cd /path/to/gamestake1
```

## Step 2: Set Up Environment Variables

Create a `.env` file in the project root (optional for local dev with Docker):

```bash
# Backend environment variables
STRIPE_SECRET_KEY=sk_test_your_stripe_test_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
PAYPAL_CLIENT_ID=your_paypal_sandbox_client_id
PAYPAL_CLIENT_SECRET=your_paypal_sandbox_client_secret
PAYPAL_MODE=sandbox
SUMSUB_APP_TOKEN=your_sumsub_app_token
SUMSUB_SECRET_KEY=your_sumsub_secret_key
JWT_SECRET=your_local_jwt_secret_change_this
FRONTEND_URL=http://localhost:3000
```

**Note**: For local development, you can use placeholder values. The app will show warnings but will run.

## Step 3: Start Docker Services

Start PostgreSQL and Redis using Docker Compose:

```bash
# Start only database services (PostgreSQL and Redis)
docker-compose up -d postgres redis

# Wait a few seconds for services to be ready
sleep 5

# Verify services are running
docker-compose ps
```

## Step 4: Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

## Step 5: Run Database Migrations

```bash
cd backend

# Set database URL (matches docker-compose.yml)
export DATABASE_URL="postgresql://gamestake1:dev_password_change_in_production@localhost:5432/gamestake1"

# Run migrations
npm run migrate

cd ..
```

## Step 6: Start Backend API

In a new terminal window:

```bash
cd backend

# Set environment variables
export DATABASE_URL="postgresql://gamestake1:dev_password_change_in_production@localhost:5432/gamestake1"
export REDIS_URL="redis://localhost:6379"
export JWT_SECRET="dev_jwt_secret_change_in_production"
export STRIPE_SECRET_KEY="sk_test_placeholder"
export STRIPE_WEBHOOK_SECRET="whsec_placeholder"
export PAYPAL_CLIENT_ID="paypal_client_id_placeholder"
export PAYPAL_CLIENT_SECRET="paypal_client_secret_placeholder"
export PAYPAL_MODE="sandbox"
export SUMSUB_APP_TOKEN="sumsub_app_token_placeholder"
export SUMSUB_SECRET_KEY="sumsub_secret_key_placeholder"
export FRONTEND_URL="http://localhost:3000"
export PORT=3001

# Start backend
npm run dev
```

The backend should start on `http://localhost:3001`

## Step 7: Start Frontend

In another new terminal window:

```bash
cd frontend

# Set environment variables
export VITE_API_URL="http://localhost:3001/api"
export VITE_STRIPE_PUBLISHABLE_KEY="pk_test_placeholder"

# Start frontend
npm run dev
```

The frontend should start on `http://localhost:3000`

## Step 8: Verify Everything Works

1. Open `http://localhost:3000` in your browser
2. Register a new account
3. Login
4. Try making a test payment (will fail with placeholder keys, but UI should work)

## Alternative: Run Everything with Docker Compose

For a simpler setup, you can run everything in Docker:

```bash
# Build and start all services
docker-compose up --build

# This will start:
# - PostgreSQL on port 5432
# - Redis on port 6379
# - Backend API on port 3001
# - Frontend on port 3000
```

Access the app at `http://localhost:3000`

## Troubleshooting

### Port Already in Use

If ports 3000, 3001, 5432, or 6379 are already in use:

```bash
# Find what's using the port
lsof -i :3000
lsof -i :3001
lsof -i :5432
lsof -i :6379

# Kill the process or change ports in docker-compose.yml
```

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# Check logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

### Redis Connection Issues

```bash
# Check if Redis is running
docker-compose ps redis

# Test Redis connection
docker-compose exec redis redis-cli ping
# Should return: PONG
```

### Backend Won't Start

```bash
# Check if database is accessible
psql -h localhost -U gamestake1 -d gamestake1
# Password: dev_password_change_in_production

# Check backend logs
cd backend
npm run dev
# Look for error messages
```

### Frontend Build Errors

```bash
# Clear node_modules and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install

# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

## Getting Test API Keys

### Stripe (Test Mode)

1. Sign up at [stripe.com](https://stripe.com)
2. Go to Developers > API keys
3. Copy "Publishable key" (pk_test_...) and "Secret key" (sk_test_...)
4. For webhooks, go to Developers > Webhooks > Add endpoint
5. Use Stripe CLI for local testing: `stripe listen --forward-to localhost:3001/api/payments/stripe/webhook`

### PayPal (Sandbox)

1. Sign up at [developer.paypal.com](https://developer.paypal.com)
2. Create a sandbox app
3. Copy Client ID and Secret

### SumSub (Test Mode)

1. Sign up at [sumsub.com](https://sumsub.com)
2. Create an application
3. Copy App Token and Secret Key from dashboard

## Next Steps

- Set up real API keys for testing
- Configure webhooks for Stripe and SumSub
- Review the codebase structure
- Check out `DEPLOYMENT_CHECKLIST.md` for production deployment
