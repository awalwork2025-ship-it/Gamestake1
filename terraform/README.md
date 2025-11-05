# Terraform Infrastructure

This directory contains Terraform configurations for deploying Gamestake1 to AWS.

## Architecture

- **VPC**: Isolated network with public and private subnets
- **RDS PostgreSQL**: Database in private subnet
- **ElastiCache Redis**: Cache/rate limiting in private subnet
- **ECS Fargate**: Backend API containers
- **Application Load Balancer**: Routes traffic to ECS
- **Secrets Manager**: Stores sensitive configuration

## Prerequisites

1. AWS CLI configured with appropriate credentials
2. Terraform >= 1.0 installed
3. Domain name (for SSL certificate)

## Setup

1. Set required environment variables:

```bash
export TF_VAR_db_password="your-secure-db-password"
export TF_VAR_redis_auth_token="your-redis-auth-token"
export TF_VAR_jwt_secret="your-jwt-secret"
export TF_VAR_stripe_secret_key="sk_live_..."
export TF_VAR_stripe_webhook_secret="whsec_..."
export TF_VAR_paypal_client_id="your-paypal-client-id"
export TF_VAR_paypal_client_secret="your-paypal-client-secret"
export TF_VAR_sumsub_app_token="your-sumsub-app-token"
export TF_VAR_sumsub_secret_key="your-sumsub-secret-key"
export TF_VAR_ecr_repository_url="123456789012.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend"
export TF_VAR_domain_name="yourdomain.com"
```

2. Initialize Terraform:

```bash
terraform init
```

3. Review plan:

```bash
terraform plan
```

4. Apply infrastructure:

```bash
terraform apply
```

## Post-Deployment

1. Configure DNS to point to ALB DNS name (from outputs)
2. Obtain SSL certificate via ACM and update ALB listener
3. Build and push Docker image to ECR
4. Update ECS service to use new image

## Cost Estimation

- RDS db.t3.micro: ~$15/month
- ElastiCache cache.t3.micro: ~$15/month
- ECS Fargate (2 tasks): ~$30/month
- ALB: ~$20/month
- NAT Gateway: ~$35/month
- Data transfer: Variable

**Estimated total: ~$115-150/month** (before data transfer)

## Notes

- Enable Multi-AZ for RDS in production
- Enable deletion protection for critical resources
- Set up CloudWatch alarms for monitoring
- Configure auto-scaling for ECS service
- Set up backup policies
