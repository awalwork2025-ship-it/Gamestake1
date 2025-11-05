# Terraform Infrastructure

This directory contains Terraform configuration for deploying Gamestake1 to AWS.

## Prerequisites

1. AWS CLI configured with appropriate credentials
2. Terraform >= 1.0 installed
3. Set up environment variables for sensitive values

## Setup

1. **Set environment variables for secrets:**

```bash
export TF_VAR_db_password="your-secure-db-password"
export TF_VAR_jwt_secret="your-jwt-secret-min-32-chars"
export TF_VAR_stripe_secret_key="sk_live_..."
export TF_VAR_stripe_publishable_key="pk_live_..."
export TF_VAR_paypal_client_id="your-paypal-client-id"
export TF_VAR_paypal_client_secret="your-paypal-client-secret"
export TF_VAR_sumsub_app_token="your-sumsub-app-token"
export TF_VAR_sumsub_secret_key="your-sumsub-secret-key"
export TF_VAR_redis_auth_token="your-redis-auth-token"
export TF_VAR_ecr_repository_url="123456789012.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend"
```

2. **Initialize Terraform:**

```bash
terraform init
```

3. **Review the plan:**

```bash
terraform plan
```

4. **Apply the configuration:**

```bash
terraform apply
```

## Customization

Edit `variables.tf` to customize:
- AWS region
- Instance sizes
- VPC CIDR blocks
- Resource counts

## Important Notes

- Database passwords and secrets are stored in AWS Secrets Manager
- SSL certificates should be created in ACM before deploying
- ECR repository must be created and Docker images pushed before deployment
- For production, configure Terraform backend in `main.tf` for state management
