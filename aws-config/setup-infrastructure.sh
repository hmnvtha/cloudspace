#!/bin/bash

# CloudStore AWS Infrastructure Setup Script
# This script creates all necessary AWS resources for the CloudStore application

set -e

# Configuration
PROJECT_NAME="cloudstore"
REGION=${AWS_REGION:-"us-east-1"}
BUCKET_NAME=${S3_BUCKET_NAME:-"cloudstore-files-$(date +%s)"}
TABLE_NAME=${DYNAMODB_TABLE_NAME:-"cloudstore-files"}
LAMBDA_ROLE_NAME=${LAMBDA_ROLE_NAME:-"cloudstore-lambda-role"}

echo "🚀 Setting up CloudStore AWS Infrastructure..."
echo "Region: $REGION"
echo "S3 Bucket: $BUCKET_NAME"
echo "DynamoDB Table: $TABLE_NAME"

# 1. Create S3 Bucket
echo "📦 Creating S3 bucket..."
aws s3 mb s3://$BUCKET_NAME --region $REGION

# Configure S3 bucket for web access
aws s3api put-bucket-cors --bucket $BUCKET_NAME --cors-configuration file://s3-cors-config.json

# 2. Create DynamoDB Table
echo "🗄️ Creating DynamoDB table..."
aws dynamodb create-table \
    --table-name $TABLE_NAME \
    --attribute-definitions \
        AttributeName=userId,AttributeType=S \
        AttributeName=fileId,AttributeType=S \
    --key-schema \
        AttributeName=userId,KeyType=HASH \
        AttributeName=fileId,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST \
    --region $REGION

# 3. Create IAM Role for Lambda
echo "🔐 Creating IAM role for Lambda..."
aws iam create-role \
    --role-name $LAMBDA_ROLE_NAME \
    --assume-role-policy-document file://lambda-trust-policy.json

# Attach policies to the role
aws iam attach-role-policy \
    --role-name $LAMBDA_ROLE_NAME \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws iam attach-role-policy \
    --role-name $LAMBDA_ROLE_NAME \
    --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess

aws iam attach-role-policy \
    --role-name $LAMBDA_ROLE_NAME \
    --policy-arn arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess

# 4. Get Role ARN
ROLE_ARN=$(aws iam get-role --role-name $LAMBDA_ROLE_NAME --query 'Role.Arn' --output text)
echo "Lambda Role ARN: $ROLE_ARN"

# 5. Create environment file
echo "📝 Creating environment configuration..."
cat > ../backend/.env << EOF
AWS_REGION=$REGION
S3_BUCKET_NAME=$BUCKET_NAME
DYNAMODB_TABLE_NAME=$TABLE_NAME
LAMBDA_ROLE_ARN=$ROLE_ARN
EOF

cat > ../.env << EOF
REACT_APP_API_URL=https://your-api-id.execute-api.$REGION.amazonaws.com/dev
REACT_APP_AWS_REGION=$REGION
REACT_APP_S3_BUCKET=$BUCKET_NAME
EOF

echo "✅ AWS Infrastructure setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Wait a few minutes for resources to be fully created"
echo "2. Deploy Lambda functions: cd backend/lambda && ./deploy.sh"
echo "3. Create API Gateway (see api-gateway-setup.sh)"
echo "4. Update REACT_APP_API_URL in .env with your actual API Gateway endpoint"
