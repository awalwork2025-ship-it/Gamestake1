# AWS Secrets Manager for sensitive configuration
# 
# Security best practice: Store secrets in Secrets Manager, not in code or environment variables

resource "aws_secretsmanager_secret" "database_url" {
  name = "${var.app_name}/database-url"

  tags = {
    Name = "${var.app_name}-database-url"
  }
}

resource "aws_secretsmanager_secret_version" "database_url" {
  secret_id = aws_secretsmanager_secret.database_url.id
  secret_string = "postgresql://${aws_db_instance.main.username}:${var.db_password}@${aws_db_instance.main.endpoint}/${aws_db_instance.main.db_name}"
}

resource "aws_secretsmanager_secret" "redis_url" {
  name = "${var.app_name}/redis-url"

  tags = {
    Name = "${var.app_name}-redis-url"
  }
}

resource "aws_secretsmanager_secret_version" "redis_url" {
  secret_id = aws_secretsmanager_secret.redis_url.id
  secret_string = "redis://:${var.redis_auth_token}@${aws_elasticache_replication_group.main.configuration_endpoint_address}:${aws_elasticache_replication_group.main.port}"
}

resource "aws_secretsmanager_secret" "jwt_secret" {
  name = "${var.app_name}/jwt-secret"

  tags = {
    Name = "${var.app_name}-jwt-secret"
  }
}

resource "aws_secretsmanager_secret_version" "jwt_secret" {
  secret_id     = aws_secretsmanager_secret.jwt_secret.id
  secret_string = var.jwt_secret # Set via TF_VAR_jwt_secret
}

resource "aws_secretsmanager_secret" "stripe_secret_key" {
  name = "${var.app_name}/stripe-secret-key"

  tags = {
    Name = "${var.app_name}-stripe-secret-key"
  }
}

resource "aws_secretsmanager_secret_version" "stripe_secret_key" {
  secret_id     = aws_secretsmanager_secret.stripe_secret_key.id
  secret_string = var.stripe_secret_key # Set via TF_VAR_stripe_secret_key
}

resource "aws_secretsmanager_secret" "stripe_webhook_secret" {
  name = "${var.app_name}/stripe-webhook-secret"

  tags = {
    Name = "${var.app_name}-stripe-webhook-secret"
  }
}

resource "aws_secretsmanager_secret_version" "stripe_webhook_secret" {
  secret_id     = aws_secretsmanager_secret.stripe_webhook_secret.id
  secret_string = var.stripe_webhook_secret # Set via TF_VAR_stripe_webhook_secret
}

resource "aws_secretsmanager_secret" "paypal_client_id" {
  name = "${var.app_name}/paypal-client-id"

  tags = {
    Name = "${var.app_name}-paypal-client-id"
  }
}

resource "aws_secretsmanager_secret_version" "paypal_client_id" {
  secret_id     = aws_secretsmanager_secret.paypal_client_id.id
  secret_string = var.paypal_client_id # Set via TF_VAR_paypal_client_id
}

resource "aws_secretsmanager_secret" "paypal_client_secret" {
  name = "${var.app_name}/paypal-client-secret"

  tags = {
    Name = "${var.app_name}-paypal-client-secret"
  }
}

resource "aws_secretsmanager_secret" "sumsub_app_token" {
  name = "${var.app_name}/sumsub-app-token"

  tags = {
    Name = "${var.app_name}-sumsub-app-token"
  }
}

resource "aws_secretsmanager_secret" "sumsub_secret_key" {
  name = "${var.app_name}/sumsub-secret-key"

  tags = {
    Name = "${var.app_name}-sumsub-secret-key"
  }
}

# Variables for secrets (set via environment variables)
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

variable "stripe_webhook_secret" {
  description = "Stripe webhook secret"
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
