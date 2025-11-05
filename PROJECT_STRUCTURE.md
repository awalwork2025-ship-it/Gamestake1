# Project Structure

Complete overview of the Gamestake1 MVP codebase.

## Root Directory

```
gamestake1/
├── README.md                 # Main documentation
├── QUICKSTART.md             # Quick start guide
├── DEPLOYMENT_CHECKLIST.md   # AWS deployment steps
├── EXECUTIVE_SUMMARY.md      # Executive overview
├── CONTRIBUTING.md           # Contribution guidelines
├── PROJECT_STRUCTURE.md     # This file
├── package.json              # Workspace configuration
├── docker-compose.yml        # Local development setup
├── .gitignore               # Git ignore rules
├── .editorconfig            # Editor configuration
│
├── backend/                  # Node.js/Express backend
│   ├── src/
│   │   ├── config/          # Database, Redis config
│   │   ├── middleware/      # Auth, rate limiting, validation
│   │   ├── models/          # Database models (User, Transaction)
│   │   ├── routes/          # API routes (auth, payments, KYC)
│   │   ├── services/        # Business logic
│   │   │   ├── payment/     # Stripe & PayPal integration
│   │   │   ├── kyc/         # SumSub integration
│   │   │   └── anti-fraud/  # Fraud detection service
│   │   └── index.ts         # Application entry point
│   ├── migrations/          # Database migrations
│   ├── Dockerfile           # Backend container definition
│   ├── package.json         # Backend dependencies
│   ├── tsconfig.json        # TypeScript configuration
│   └── .env.example         # Environment variables template
│
├── frontend/                # React/TypeScript frontend
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── contexts/        # React contexts (Auth)
│   │   ├── pages/           # Page components
│   │   ├── services/        # API client
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   ├── Dockerfile           # Frontend container definition
│   ├── package.json         # Frontend dependencies
│   ├── tsconfig.json        # TypeScript configuration
│   ├── vite.config.ts      # Vite build configuration
│   └── .env.example         # Environment variables template
│
├── terraform/               # AWS infrastructure as code
│   ├── main.tf              # Main Terraform config
│   ├── variables.tf         # Variable definitions
│   ├── vpc.tf               # VPC and networking
│   ├── rds.tf               # PostgreSQL database
│   ├── redis.tf             # ElastiCache Redis
│   ├── ecs.tf               # ECS Fargate service
│   ├── alb.tf               # Application Load Balancer
│   ├── secrets.tf           # AWS Secrets Manager
│   ├── iam.tf               # IAM roles and policies
│   ├── outputs.tf           # Terraform outputs
│   └── README.md            # Terraform documentation
│
└── scripts/                 # Utility scripts
    ├── setup-local.sh       # Local development setup
    └── deploy.sh            # AWS deployment script
```

## Key Files Explained

### Backend

- **src/index.ts**: Express server setup, middleware configuration, route registration
- **src/models/**: Database models with CRUD operations
- **src/routes/**: API endpoint definitions
- **src/services/payment/**: Stripe and PayPal integration logic
- **src/services/kyc/**: SumSub KYC verification integration
- **src/services/anti-fraud/**: Multi-layered fraud detection algorithms
- **migrations/**: Database schema versioning

### Frontend

- **src/App.tsx**: Main routing and layout
- **src/pages/**: Individual page components (Login, Register, Dashboard, Payment, KYC)
- **src/contexts/AuthContext.tsx**: Authentication state management
- **src/services/api.ts**: Axios client with interceptors

### Infrastructure

- **terraform/**: Complete AWS infrastructure definition
  - VPC with public/private subnets
  - RDS PostgreSQL database
  - ElastiCache Redis
  - ECS Fargate for containers
  - Application Load Balancer
  - Secrets Manager for credentials

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL 15
- **Cache**: Redis 7
- **Authentication**: JWT
- **Payments**: Stripe, PayPal
- **KYC**: SumSub

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **Routing**: React Router
- **HTTP Client**: Axios
- **UI**: Custom CSS (can be replaced with Tailwind/MUI)

### Infrastructure
- **Containerization**: Docker
- **Orchestration**: Docker Compose (local), ECS Fargate (AWS)
- **IaC**: Terraform
- **Cloud**: AWS (VPC, RDS, ElastiCache, ECS, ALB, Secrets Manager)

## Design Principles

1. **Modularity**: Small, focused modules with single responsibilities
2. **Type Safety**: TypeScript throughout for compile-time error detection
3. **Security First**: Multiple layers of security (auth, rate limiting, fraud detection)
4. **Scalability**: Stateless backend enables horizontal scaling
5. **Documentation**: Inline comments explain crucial design decisions

## Next Steps for Enhancement

- Add unit and integration tests
- Implement email notifications
- Add webhook handlers for payment status updates
- Build admin dashboard for fraud review
- Add more payment methods
- Implement machine learning for fraud detection
- Add multi-factor authentication
- Build mobile app (React Native)
