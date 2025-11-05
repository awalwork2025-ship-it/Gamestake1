# Gamestake1 MVP

A secure payment platform MVP with identity verification and anti-fraud capabilities.

## Architecture Overview

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + TypeScript
- **Database**: PostgreSQL
- **Cache**: Redis
- **Payments**: Stripe & PayPal
- **Identity Verification**: SumSub
- **Infrastructure**: AWS (via Terraform)

## Quick Start

See [LOCAL_SETUP.md](./LOCAL_SETUP.md) for detailed local development instructions.

See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for production deployment guide.

See [EXECUTIVE_SUMMARY.md](./EXECUTIVE_SUMMARY.md) for high-level overview.

## Development

```bash
# Install dependencies
npm install

# Start all services with Docker
docker-compose up

# Or run locally (requires local PostgreSQL and Redis)
npm run dev
```

## Project Structure

```
gamestake1/
├── backend/          # Express API server
├── frontend/         # React application
├── terraform/        # AWS infrastructure as code
└── docs/            # Additional documentation
```
