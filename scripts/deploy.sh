#!/bin/bash

# Deployment script for AWS
# Builds Docker images, pushes to ECR, and updates ECS service

set -e

AWS_REGION=${AWS_REGION:-us-east-1}
ECR_REPOSITORY=${ECR_REPOSITORY:-gamestake1-backend}
AWS_ACCOUNT_ID=${AWS_ACCOUNT_ID:-}

if [ -z "$AWS_ACCOUNT_ID" ]; then
  echo "Error: AWS_ACCOUNT_ID environment variable not set"
  exit 1
fi

ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}"

echo "Building Docker image..."
cd backend
docker build -t ${ECR_REPOSITORY}:latest .

echo "Logging in to ECR..."
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_URI}

echo "Tagging image..."
docker tag ${ECR_REPOSITORY}:latest ${ECR_URI}:latest

echo "Pushing image to ECR..."
docker push ${ECR_URI}:latest

echo "Forcing ECS service update..."
aws ecs update-service \
  --cluster gamestake1-cluster \
  --service gamestake1-backend-service \
  --force-new-deployment \
  --region ${AWS_REGION}

echo "Deployment initiated. Check ECS console for status."
