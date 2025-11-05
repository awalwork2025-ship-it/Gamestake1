# Gamestake1 - Payment Processing Platform MVP

A secure payment processing platform with KYC verification and anti-fraud capabilities, built with TypeScript, React, and Node.js.

## Features

- **User Authentication**: Secure JWT-based authentication with password hashing
- **Payment Processing**: Integration with Stripe and PayPal
- **KYC Verification**: Identity verification via SumSub
- **Anti-Fraud Detection**: Multi-layered fraud detection system
- **Rate Limiting**: API protection against abuse
- **Docker Support**: Full containerization for easy deployment

## Architecture

- **Backend**: Node.js/Express with TypeScript
- **Frontend**: React with TypeScript and Vite
- **Database**: PostgreSQL
- **Cache/Rate Limiting**: Redis
- **Deployment**: Docker Compose (local) / AWS ECS Fargate (production)

## Prerequisites

- Node.js >= 18.0.0
- Docker and Docker Compose
- PostgreSQL 15+ (if running outside Docker)
- Redis 7+ (if running outside Docker)

## How to Run Locally (Mac zsh)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd gamestake1
```

### 2. Set Up Environment Variables

Create `.env` files from examples:

```bash
# Backend environment
cp backend/.env.example backend/.env

# Edit backend/.env and add your API keys:
# - Stripe keys (use test keys from https://dashboard.stripe.com/test/apikeys)
# - PayPal credentials (use sandbox from https://developer.paypal.com/dashboard/applications/sandbox)
# - SumSub credentials (from https://portal.sumsub.com/#/appSettings/integrations)
```

**Important**: For development, use:
- Stripe test mode keys (`sk_test_...` and `pk_test_...`)
- PayPal sandbox mode (`PAYPAL_MODE=sandbox`)
- SumSub test environment credentials

### 3. Start Docker Services

```bash
# Start all services (PostgreSQL, Redis, Backend, Frontend)
docker-compose up

# Or run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

The services will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- PostgreSQL: localhost:5432
- Redis: localhost:6379

### 4. Run Database Migrations

The backend Docker container automatically runs migrations on startup. If you need to run them manually:

```bash
# Access backend container
docker-compose exec backend sh

# Run migrations
npm run migrate:up
```

### 5. Access the Application

1. Open http://localhost:3000 in your browser
2. Register a new account
3. Navigate to KYC verification to complete identity verification
4. Make a test payment using Stripe or PayPal test credentials

### Alternative: Run Without Docker

If you prefer to run services locally:

```bash
# Terminal 1: Start PostgreSQL
# Install via Homebrew: brew install postgresql@15
brew services start postgresql@15
createdb gamestake1

# Terminal 2: Start Redis
# Install via Homebrew: brew install redis
brew services start redis

# Terminal 3: Backend
cd backend
npm install
npm run migrate:up
npm run dev

# Terminal 4: Frontend
cd frontend
npm install
npm run dev
```

## Project Structure

```
gamestake1/
├── backend/                 # Node.js/Express backend
│   ├── src/
│   │   ├── config/         # Database, Redis configuration
│   │   ├── middleware/     # Auth, rate limiting, validation
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic (payments, KYC, fraud)
│   │   └── index.ts        # Application entry point
│   ├── migrations/         # Database migrations
│   └── Dockerfile
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts (Auth)
│   │   ├── pages/          # Page components
│   │   └── services/       # API client
│   └── Dockerfile
├── terraform/              # AWS infrastructure as code
├── scripts/                # Deployment scripts
└── docker-compose.yml      # Local development setup
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Payments
- `POST /api/payments/stripe/create-intent` - Create Stripe payment intent
- `POST /api/payments/stripe/confirm` - Confirm Stripe payment
- `POST /api/payments/paypal/create` - Create PayPal payment
- `POST /api/payments/paypal/execute` - Execute PayPal payment
- `GET /api/payments/transactions` - Get user transactions

### KYC
- `POST /api/kyc/init` - Initialize KYC verification
- `GET /api/kyc/status` - Check KYC status

## Environment Variables

See `backend/.env.example` for all required environment variables.

### Required for Development:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT token signing
- `STRIPE_SECRET_KEY` - Stripe test secret key
- `STRIPE_PUBLISHABLE_KEY` - Stripe test publishable key
- `PAYPAL_CLIENT_ID` - PayPal sandbox client ID
- `PAYPAL_CLIENT_SECRET` - PayPal sandbox client secret
- `PAYPAL_MODE` - Set to `sandbox` for development
- `SUMSUB_APP_TOKEN` - SumSub application token
- `SUMSUB_SECRET_KEY` - SumSub secret key
- `REDIS_URL` - Redis connection URL

## Development

### Backend

```bash
cd backend
npm install
npm run dev          # Start with hot reload
npm run build        # Build TypeScript
npm run migrate:up   # Run migrations
npm run migrate:down # Rollback migrations
```

### Frontend

```bash
cd frontend
npm install
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview production build
```

## Testing

```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd frontend
npm test
```

## Security Features

- Password hashing with bcrypt
- JWT authentication
- Rate limiting on all endpoints
- Input validation and sanitization
- SQL injection prevention (parameterized queries)
- CORS configuration
- Helmet.js security headers
- Fraud detection with risk scoring

## Production Deployment

See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for detailed production deployment instructions.

## License

Proprietary - All rights reserved
