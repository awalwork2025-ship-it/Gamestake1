# Project Structure

```
gamestake1/
├── backend/                 # Backend API (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── config/         # Database, Redis configuration
│   │   ├── entities/       # TypeORM entities (User, Transaction, etc.)
│   │   ├── migrations/     # Database migrations
│   │   ├── middleware/     # Auth, rate limiting, error handling
│   │   ├── routes/         # API route handlers
│   │   ├── services/       # Business logic (auth, payments, fraud, KYC)
│   │   └── index.ts        # Application entry point
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/               # Frontend (React + TypeScript + Vite)
│   ├── src/
│   │   ├── contexts/       # React contexts (Auth)
│   │   ├── pages/          # Page components (Login, Dashboard, Payment, etc.)
│   │   ├── services/       # API client
│   │   ├── App.tsx         # Main app component
│   │   └── main.tsx        # Entry point
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── terraform/              # AWS Infrastructure as Code
│   ├── main.tf            # VPC, subnets, networking
│   ├── rds.tf             # PostgreSQL database
│   ├── redis.tf           # ElastiCache Redis
│   ├── ecs.tf             # ECS Fargate containers
│   ├── alb.tf             # Application Load Balancer
│   ├── iam.tf             # IAM roles and policies
│   ├── secrets.tf         # AWS Secrets Manager
│   ├── variables.tf       # Terraform variables
│   ├── outputs.tf         # Terraform outputs
│   └── README.md
│
├── docker-compose.yml      # Local development with Docker
├── package.json           # Root package.json (workspaces)
├── .gitignore
├── README.md              # Main README
├── LOCAL_SETUP.md         # Local development guide
├── DEPLOYMENT_CHECKLIST.md # Production deployment checklist
├── EXECUTIVE_SUMMARY.md   # High-level overview for founders
└── PROJECT_STRUCTURE.md   # This file
```

## Key Design Decisions

### Backend Architecture
- **Modular Services**: Each service (auth, payments, fraud, KYC) is self-contained
- **TypeORM**: Type-safe database access with migrations
- **Express Middleware**: Chain of responsibility for auth, validation, rate limiting
- **Error Handling**: Centralized error handler for consistent responses

### Frontend Architecture
- **React Context**: Global state management (auth)
- **React Query**: Server state management and caching
- **TypeScript**: Type safety throughout
- **Vite**: Fast development and optimized builds

### Security
- **Secrets Management**: AWS Secrets Manager in production
- **Password Hashing**: bcrypt with 10 rounds
- **JWT Tokens**: Stateless authentication
- **Rate Limiting**: Redis-based distributed rate limiting
- **Input Validation**: express-validator on all endpoints

### Infrastructure
- **Terraform**: Infrastructure as code for reproducible deployments
- **VPC**: Isolated network with private subnets
- **ECS Fargate**: Serverless containers (no EC2 management)
- **RDS**: Managed PostgreSQL with backups
- **ElastiCache**: Managed Redis for caching/rate limiting

## Module Responsibilities

### Backend Services

**auth.service.ts**
- User registration and login
- Password hashing and verification
- JWT token generation and validation

**stripe.service.ts**
- Stripe payment intent creation
- Payment processing
- Webhook handling
- Customer management

**paypal.service.ts**
- PayPal payment creation
- Payment execution
- Webhook handling

**sumsub.service.ts**
- SumSub applicant creation
- Access token generation
- Webhook handling for verification status

**fraud.service.ts**
- Velocity checks
- Amount anomaly detection
- Failed payment pattern detection
- KYC requirement enforcement
- Risk scoring

### Frontend Pages

**Login.tsx / Register.tsx**
- User authentication UI
- Form validation
- Error handling

**Dashboard.tsx**
- User profile display
- KYC status
- Quick actions

**Payment.tsx**
- Payment form
- Stripe Elements integration
- PayPal redirect flow

**KYC.tsx**
- Identity verification initiation
- Status display
- SumSub widget integration (in production)

**Transactions.tsx**
- Transaction history
- Status display
- Filtering/pagination

## Data Flow

### Payment Flow
1. User submits payment form → Frontend
2. Frontend calls `/api/payments/stripe/create-intent` → Backend
3. Backend performs fraud checks → FraudService
4. If approved, create Stripe payment intent → StripeService
5. Frontend collects payment method → Stripe Elements
6. Frontend confirms payment → Backend
7. Backend processes payment → StripeService
8. Stripe webhook confirms status → Backend
9. Transaction saved to database

### KYC Flow
1. User requests verification → Frontend
2. Frontend calls `/api/kyc/token` → Backend
3. Backend creates SumSub applicant → SumSubService
4. Backend generates access token → SumSubService
5. Frontend loads SumSub widget → SumSub SDK
6. User completes verification → SumSub
7. SumSub webhook updates status → Backend
8. User KYC status updated → Database

## Environment Variables

See `.env.example` files in each directory for required variables.

## Testing Strategy

- Unit tests for services (to be added)
- Integration tests for API endpoints (to be added)
- E2E tests for critical flows (to be added)

## Deployment

See `DEPLOYMENT_CHECKLIST.md` for detailed production deployment steps.
