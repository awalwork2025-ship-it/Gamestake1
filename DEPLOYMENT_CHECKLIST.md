# AWS Deployment Checklist

This checklist covers the steps required to deploy Gamestake1 to production on AWS.

## Pre-Deployment Setup

### 1. AWS Account Setup
- [ ] Create AWS account with appropriate permissions
- [ ] Set up AWS CLI with credentials (`aws configure`)
- [ ] Create IAM user with EC2, RDS, ECS, ECR, Secrets Manager permissions
- [ ] Enable MFA on root account
- [ ] Set up billing alerts

### 2. Domain and SSL Certificate
- [ ] Register domain name (e.g., via Route 53 or external registrar)
- [ ] Request SSL certificate in AWS Certificate Manager (ACM)
- [ ] Verify domain ownership
- [ ] Note the certificate ARN for Terraform configuration

### 3. Third-Party Service Accounts

#### Stripe
- [ ] Create Stripe account: https://dashboard.stripe.com/register
- [ ] Complete business verification
- [ ] Get live API keys from: https://dashboard.stripe.com/apikeys
- [ ] Configure webhook endpoints (if needed)
- [ ] Test with small transactions first

#### PayPal
- [ ] Create PayPal Business account: https://www.paypal.com/businessprofile
- [ ] Complete business verification
- [ ] Create app in PayPal Developer Dashboard: https://developer.paypal.com/dashboard/applications
- [ ] Get live client ID and secret
- [ ] Test with sandbox first, then switch to live

#### SumSub
- [ ] Create SumSub account: https://sumsub.com
- [ ] Complete onboarding
- [ ] Get API credentials from: https://portal.sumsub.com/#/appSettings/integrations
- [ ] Configure verification flow and document requirements
- [ ] Test KYC flow thoroughly

### 4. Container Registry Setup
- [ ] Create ECR repository for backend:
  ```bash
  aws ecr create-repository --repository-name gamestake1-backend --region us-east-1
  ```
- [ ] Note the repository URI (format: `123456789012.dkr.ecr.us-east-1.amazonaws.com/gamestake1-backend`)
- [ ] Build and push Docker image (see deployment script)

## Infrastructure Deployment

### 5. Terraform Setup
- [ ] Install Terraform >= 1.0
- [ ] Navigate to `terraform/` directory
- [ ] Review and customize `variables.tf` if needed
- [ ] Set all required environment variables:
  ```bash
  export TF_VAR_db_password="<secure-password>"
  export TF_VAR_jwt_secret="<min-32-chars-secret>"
  export TF_VAR_stripe_secret_key="sk_live_..."
  export TF_VAR_stripe_publishable_key="pk_live_..."
  export TF_VAR_paypal_client_id="<paypal-client-id>"
  export TF_VAR_paypal_client_secret="<paypal-client-secret>"
  export TF_VAR_sumsub_app_token="<sumsub-token>"
  export TF_VAR_sumsub_secret_key="<sumsub-secret>"
  export TF_VAR_redis_auth_token="<secure-redis-token>"
  export TF_VAR_ecr_repository_url="<ecr-repo-uri>"
  export TF_VAR_ssl_certificate_arn="<acm-certificate-arn>"
  export TF_VAR_domain_name="yourdomain.com"
  ```

### 6. Deploy Infrastructure
- [ ] Initialize Terraform:
  ```bash
  cd terraform
  terraform init
  ```
- [ ] Review deployment plan:
  ```bash
  terraform plan
  ```
- [ ] Apply configuration:
  ```bash
  terraform apply
  ```
- [ ] Save outputs (ALB DNS name, database endpoint, etc.)
- [ ] Configure Terraform backend (S3) for state management (see terraform/main.tf)

### 7. Database Setup
- [ ] Connect to RDS instance and verify connectivity
- [ ] Run database migrations:
  ```bash
  # Via ECS task or bastion host
  npm run migrate:up
  ```
- [ ] Verify tables created correctly
- [ ] Set up automated backups (already configured in Terraform)

### 8. Application Deployment
- [ ] Build and push Docker image:
  ```bash
  ./scripts/deploy.sh
  ```
- [ ] Verify ECS service is running:
  ```bash
  aws ecs describe-services --cluster gamestake1-cluster --services gamestake1-backend-service
  ```
- [ ] Check CloudWatch logs for errors
- [ ] Verify health check endpoint: `http://<alb-dns>/health`

## Security Hardening

### 9. Security Configuration
- [ ] Review and tighten security groups (only necessary ports open)
- [ ] Enable VPC Flow Logs for network monitoring
- [ ] Set up AWS WAF rules for ALB (if needed)
- [ ] Configure CloudTrail for API auditing
- [ ] Set up GuardDuty for threat detection
- [ ] Enable AWS Shield (Basic is free)

### 10. Secrets Management
- [ ] Verify all secrets are in AWS Secrets Manager
- [ ] Rotate secrets regularly (set calendar reminders)
- [ ] Limit IAM policies to minimum required permissions
- [ ] Enable secrets rotation (AWS Secrets Manager rotation)

### 11. Monitoring and Alerting
- [ ] Set up CloudWatch alarms for:
  - [ ] High CPU/memory usage
  - [ ] Database connection errors
  - [ ] ALB 5xx errors
  - [ ] ECS service failures
- [ ] Configure SNS topics for alerts
- [ ] Set up CloudWatch dashboards
- [ ] Enable X-Ray for distributed tracing (optional)

## Frontend Deployment

### 12. Frontend Hosting
- [ ] Build frontend:
  ```bash
  cd frontend
  npm run build
  ```
- [ ] Option 1: Deploy to S3 + CloudFront:
  - [ ] Create S3 bucket for static hosting
  - [ ] Upload build files
  - [ ] Configure CloudFront distribution
  - [ ] Set up CloudFront to point to ALB for API calls
- [ ] Option 2: Deploy via ECS (separate service)
- [ ] Update frontend environment variables:
  - `VITE_API_URL` - Point to ALB DNS name
  - `VITE_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key

### 13. DNS Configuration
- [ ] Create Route 53 hosted zone (if using Route 53)
- [ ] Create A record pointing to ALB
- [ ] Create CNAME for www subdomain (if needed)
- [ ] Update SSL certificate listener in ALB configuration
- [ ] Test domain accessibility

## Post-Deployment

### 14. Testing
- [ ] Test user registration and login
- [ ] Test KYC verification flow
- [ ] Test Stripe payment (use real card with small amount)
- [ ] Test PayPal payment
- [ ] Verify fraud detection is working
- [ ] Test rate limiting
- [ ] Verify email verification flow (if implemented)

### 15. Performance Optimization
- [ ] Enable CloudFront caching for static assets
- [ ] Configure database connection pooling
- [ ] Set up Redis caching for frequently accessed data
- [ ] Enable ECS auto-scaling based on CPU/memory
- [ ] Configure ALB connection draining

### 16. Backup and Disaster Recovery
- [ ] Verify RDS automated backups are running
- [ ] Test database restore procedure
- [ ] Document disaster recovery runbook
- [ ] Set up cross-region backup (optional)
- [ ] Test failover procedures

### 17. Compliance and Documentation
- [ ] Document API endpoints
- [ ] Create runbook for common operations
- [ ] Set up log retention policies
- [ ] Ensure GDPR compliance (if applicable)
- [ ] Document data retention policies
- [ ] Create incident response plan

## Maintenance

### 18. Ongoing Operations
- [ ] Set up scheduled health checks
- [ ] Monitor error rates and performance metrics
- [ ] Review CloudWatch logs weekly
- [ ] Update dependencies monthly
- [ ] Review and rotate secrets quarterly
- [ ] Conduct security audits annually

### 19. Scaling Considerations
- [ ] Monitor database performance, consider read replicas if needed
- [ ] Configure ECS auto-scaling policies
- [ ] Consider ElastiCache for caching if not already enabled
- [ ] Plan for multi-region deployment if needed

## Cost Optimization

### 20. Cost Management
- [ ] Set up AWS Cost Explorer alerts
- [ ] Review and optimize instance sizes
- [ ] Use Reserved Instances for RDS (if predictable usage)
- [ ] Enable S3 lifecycle policies for logs
- [ ] Review CloudWatch log retention periods

## Rollback Plan

If issues occur after deployment:

1. **Quick Rollback**: Update ECS service to previous task definition
2. **Database Rollback**: Restore from RDS snapshot if needed
3. **Infrastructure Rollback**: Use `terraform destroy` (carefully!) or revert Terraform changes

## Support Contacts

- AWS Support: https://console.aws.amazon.com/support
- Stripe Support: https://support.stripe.com
- PayPal Support: https://www.paypal.com/selfhelp/home
- SumSub Support: https://sumsub.com/support

## Notes

- Always test in staging environment first
- Keep production secrets separate from development
- Monitor costs closely during initial deployment
- Have rollback plan ready before deployment
- Test disaster recovery procedures regularly
