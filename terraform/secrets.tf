/**
 * AWS Secrets Manager configuration
 * Stores sensitive application secrets securely
 */

resource "aws_secretsmanager_secret" "database" {
  name        = "${var.project_name}/database"
  description = "Database connection string"

  tags = {
    Name = "${var.project_name}-database-secret"
  }
}

resource "aws_secretsmanager_secret_version" "database" {
  secret_id = aws_secretsmanager_secret.database.id
  secret_string = jsonencode({
    DATABASE_URL = "postgresql://gamestake1:${var.db_password}@${aws_db_instance.main.endpoint}/gamestake1"
  })
}

resource "aws_secretsmanager_secret" "app" {
  name        = "${var.project_name}/app"
  description = "Application secrets (JWT, API keys, etc.)"

  tags = {
    Name = "${var.project_name}-app-secret"
  }
}

resource "aws_secretsmanager_secret_version" "app" {
  secret_id = aws_secretsmanager_secret.app.id
  secret_string = jsonencode({
    JWT_SECRET            = var.jwt_secret
    STRIPE_SECRET_KEY     = var.stripe_secret_key
    STRIPE_PUBLISHABLE_KEY = var.stripe_publishable_key
    PAYPAL_CLIENT_ID      = var.paypal_client_id
    PAYPAL_CLIENT_SECRET  = var.paypal_client_secret
    PAYPAL_MODE           = var.environment == "prod" ? "live" : "sandbox"
    SUMSUB_APP_TOKEN      = var.sumsub_app_token
    SUMSUB_SECRET_KEY     = var.sumsub_secret_key
    SUMSUB_BASE_URL       = "https://api.sumsub.com"
    REDIS_URL             = "redis://:${var.redis_auth_token}@${aws_elasticache_replication_group.main.configuration_endpoint_address}:6379"
  })
}

# Variables for secrets (should be passed via environment variables)
variable "db_password" {
  description = "Database password"
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "JWT secret key"
  type        = string
  sensitive   = true
}

variable "stripe_secret_key" {
  description = "Stripe secret key"
  type        = string
  sensitive   = true
}

variable "stripe_publishable_key" {
  description = "Stripe publishable key"
  type        = string
  sensitive   = true
}

variable "paypal_client_id" {
  description = "PayPal client ID"
  type        = string
  sensitive   = true
}

variable "paypal_client_secret" {
  description = "PayPal client secret"
  type        = string
  sensitive   = true
}

variable "sumsub_app_token" {
  description = "SumSub app token"
  type        = string
  sensitive   = true
}

variable "sumsub_secret_key" {
  description = "SumSub secret key"
  type        = string
  sensitive   = true
}

variable "redis_auth_token" {
  description = "Redis authentication token"
  type        = string
  sensitive   = true
}

variable "ecr_repository_url" {
  description = "ECR repository URL for backend image"
  type        = string
}
