# Deployment Checklist for AWS Production

This checklist ensures a secure and reliable production deployment.

## Pre-Deployment

### 1. Security Review
- [ ] Review all environment variables and secrets
- [ ] Remove any hardcoded credentials from code
- [ ] Enable all security features (encryption, HTTPS, etc.)
- [ ] Review IAM roles and policies (principle of least privilege)
- [ ] Set up AWS WAF rules if needed
- [ ] Configure VPC security groups (restrict access)

### 2. API Keys and Secrets
- [ ] Obtain production Stripe keys (switch from test to live)
- [ ] Obtain production PayPal credentials (switch from sandbox to live)
- [ ] Obtain production SumSub credentials
- [ ] Generate strong JWT secret (use crypto.randomBytes)
- [ ] Generate strong database password
- [ ] Generate strong Redis auth token
- [ ] Store all secrets in AWS Secrets Manager (via Terraform)

### 3. Database Setup
- [ ] Choose appropriate RDS instance size
- [ ] Enable Multi-AZ for high availability
- [ ] Enable automated backups (7-day retention minimum)
- [ ] Enable encryption at rest
- [ ] Set up read replicas if needed
- [ ] Configure backup window (low-traffic hours)
- [ ] Test database restore procedure

### 4. Infrastructure as Code
- [ ] Review Terraform configurations
- [ ] Set all required Terraform variables
- [ ] Enable deletion protection for production resources
- [ ] Configure auto-scaling for ECS
- [ ] Set up CloudWatch alarms
- [ ] Configure log retention policies

## Deployment Steps

### 1. AWS Account Setup
```bash
# Configure AWS CLI
aws configure

# Verify access
aws sts get-caller-identity
```

### 2. Create ECR Repository
```bash
# Create ECR repository for backend
aws ecr create-repository --repository-name gamestake1-backend --region us-east-1

# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
```

### 3. Build and Push Docker Image
```bash
cd backend

# Build image
docker build -t gamestake1-backend .

# Tag for ECR
docker tag gamestake1-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend:latest

# Push to ECR
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend:latest
```

### 4. Set Terraform Variables
```bash
cd terraform

# Set all required variables (see terraform/README.md)
export TF_VAR_db_password="<strong-password>"
export TF_VAR_redis_auth_token="<strong-token>"
export TF_VAR_jwt_secret="<strong-secret>"
export TF_VAR_stripe_secret_key="sk_live_..."
export TF_VAR_stripe_webhook_secret="whsec_..."
export TF_VAR_paypal_client_id="<production-client-id>"
export TF_VAR_paypal_client_secret="<production-secret>"
export TF_VAR_sumsub_app_token="<production-token>"
export TF_VAR_sumsub_secret_key="<production-secret>"
export TF_VAR_ecr_repository_url="<account-id>.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend"
export TF_VAR_domain_name="yourdomain.com"
export TF_VAR_environment="prod"
```

### 5. Deploy Infrastructure
```bash
cd terraform

# Initialize Terraform
terraform init

# Review plan
terraform plan

# Apply (this creates all AWS resources)
terraform apply
```

### 6. Configure DNS
- [ ] Create A record pointing to ALB DNS name (from Terraform outputs)
- [ ] Wait for DNS propagation (can take up to 48 hours, usually faster)

### 7. SSL Certificate
```bash
# Request ACM certificate
aws acm request-certificate \
  --domain-name yourdomain.com \
  --validation-method DNS \
  --region us-east-1

# Add DNS validation records to your DNS provider
# Wait for validation (usually 5-10 minutes)

# Update ALB listener in terraform/alb.tf to use HTTPS
# Then run: terraform apply
```

### 8. Deploy Frontend
```bash
cd frontend

# Build for production
npm run build

# Option 1: Deploy to S3 + CloudFront (recommended)
aws s3 sync dist/ s3://your-frontend-bucket --delete
aws cloudfront create-invalidation --distribution-id <distribution-id> --paths "/*"

# Option 2: Deploy to S3 static website hosting
# Configure S3 bucket for static website hosting
# Point CloudFront distribution to S3 bucket
```

### 9. Configure Webhooks

#### Stripe Webhooks
- [ ] Go to Stripe Dashboard > Developers > Webhooks
- [ ] Add endpoint: `https://yourdomain.com/api/payments/stripe/webhook`
- [ ] Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
- [ ] Copy webhook signing secret
- [ ] Update `STRIPE_WEBHOOK_SECRET` in Secrets Manager

#### SumSub Webhooks
- [ ] Go to SumSub Dashboard > Settings > Webhooks
- [ ] Add endpoint: `https://yourdomain.com/api/kyc/webhook`
- [ ] Copy webhook secret
- [ ] Update SumSub secret in Secrets Manager

## Post-Deployment

### 1. Monitoring and Alerts
- [ ] Set up CloudWatch alarms for:
  - [ ] High CPU/memory usage
  - [ ] Database connection errors
  - [ ] 5xx errors from ALB
  - [ ] Failed health checks
- [ ] Configure SNS notifications
- [ ] Set up error tracking (e.g., Sentry)

### 2. Backup Verification
- [ ] Verify automated backups are running
- [ ] Test restore procedure
- [ ] Document backup retention policy

### 3. Security Hardening
- [ ] Enable AWS GuardDuty
- [ ] Set up AWS Config for compliance
- [ ] Enable CloudTrail logging
- [ ] Review security groups (restrict to necessary ports only)
- [ ] Enable AWS Shield (DDoS protection)

### 4. Performance Testing
- [ ] Load test API endpoints
- [ ] Verify auto-scaling works
- [ ] Test database connection pooling
- [ ] Verify Redis caching is working

### 5. Documentation
- [ ] Document all endpoints
- [ ] Create runbook for common issues
- [ ] Document rollback procedure
- [ ] Create incident response plan

## Rollback Procedure

If issues occur:

1. **Rollback ECS Service**:
```bash
# Get previous task definition
aws ecs describe-task-definition --task-definition gamestake1-backend --query 'taskDefinition.revision'

# Update service to previous revision
aws ecs update-service \
  --cluster gamestake1-cluster \
  --service gamestake1-backend-service \
  --task-definition gamestake1-backend:<previous-revision>
```

2. **Rollback Frontend**:
```bash
# Revert to previous build
aws s3 sync <previous-build-directory> s3://your-frontend-bucket --delete
aws cloudfront create-invalidation --distribution-id <id> --paths "/*"
```

3. **Rollback Infrastructure**:
```bash
cd terraform
terraform destroy  # Only if necessary - be careful!
```

## Cost Optimization

- [ ] Set up billing alerts
- [ ] Review and optimize instance sizes
- [ ] Enable ECS Fargate Spot for non-critical workloads
- [ ] Set up auto-scaling to scale down during low traffic
- [ ] Review CloudWatch log retention (shorter retention = lower cost)

## Compliance

- [ ] Ensure PCI DSS compliance (if handling card data directly)
- [ ] Review GDPR compliance (data handling, user rights)
- [ ] Document data retention policies
- [ ] Set up audit logging

## Final Checklist

- [ ] All tests passing
- [ ] Monitoring and alerts configured
- [ ] Backups verified
- [ ] SSL certificate active
- [ ] Webhooks configured and tested
- [ ] Documentation complete
- [ ] Team trained on deployment process
- [ ] Incident response plan in place

## Support Contacts

- AWS Support: [support.aws.amazon.com](https://support.aws.amazon.com)
- Stripe Support: [support.stripe.com](https://support.stripe.com)
- PayPal Support: [developer.paypal.com/support](https://developer.paypal.com/support)
- SumSub Support: [sumsub.com/support](https://sumsub.com/support)

---

**Remember**: Production deployments should be done during low-traffic periods with a rollback plan ready.
