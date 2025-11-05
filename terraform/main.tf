/**
 * Main Terraform configuration for AWS deployment
 * 
 * Architecture:
 * - VPC with public and private subnets
 * - ECS Fargate for containerized backend
 * - RDS PostgreSQL for database
 * - ElastiCache Redis for caching/rate limiting
 * - Application Load Balancer
 * - CloudFront for frontend CDN
 * - S3 for frontend static hosting
 */

terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Backend configuration - uncomment and configure for production
  # backend "s3" {
  #   bucket = "gamestake1-terraform-state"
  #   key    = "terraform.tfstate"
  #   region = "us-east-1"
  # }
}

provider "aws" {
  region = var.aws_region
}

# Data sources
data "aws_availability_zones" "available" {
  state = "available"
}
