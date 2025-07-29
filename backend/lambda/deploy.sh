#!/bin/bash

# CloudStore Lambda Deployment Script
# This script deploys Lambda functions for file operations

set -e

echo "🚀 Starting CloudStore Lambda deployment..."

# Load environment variables from .env file if it exists
if [ -f "../.env" ]; then
    echo "📄 Loading environment variables from ../.env"
    export $(cat ../.env | grep -v '^#' | xargs)
fi

# Configuration
REGION=${AWS_REGION:-us-east-1}
BUCKET_NAME=${S3_BUCKET_NAME:-cloudstore-files-bucket}
TABLE_NAME=${DYNAMODB_TABLE_NAME:-cloudstore-files}
LAMBDA_ROLE_ARN=${LAMBDA_ROLE_ARN}

if [ -z "$LAMBDA_ROLE_ARN" ]; then
  echo "❌ Error: LAMBDA_ROLE_ARN environment variable is required"
  echo "Please set it to your Lambda execution role ARN"
  echo "Expected .env file location: ../.env"
  exit 1
fi

echo "📊 Configuration:"
echo "   Region: $REGION"
echo "   S3 Bucket: $BUCKET_NAME"
echo "   DynamoDB Table: $TABLE_NAME"
echo "   Role ARN: $LAMBDA_ROLE_ARN"

echo "📦 Installing Lambda dependencies..."
npm install

echo "📁 Creating deployment packages..."

# Package upload function
echo "Packaging upload-file function..."
zip -r upload-file.zip upload-file.js node_modules/ package.json

# Package delete function
echo "Packaging delete-file function..."
zip -r delete-file.zip delete-file.js node_modules/ package.json

# Package list function
echo "Packaging list-files function..."
zip -r list-files.zip list-files.js node_modules/ package.json

echo "☁️ Deploying Lambda functions..."

# Deploy upload function
aws lambda create-function \
  --function-name cloudstore-upload-file \
  --runtime nodejs18.x \
  --role $LAMBDA_ROLE_ARN \
  --handler upload-file.handler \
  --zip-file fileb://upload-file.zip \
  --environment Variables="{S3_BUCKET_NAME=$BUCKET_NAME,DYNAMODB_TABLE_NAME=cloudstore-files}" \
  --region $REGION \
  --timeout 30 \
  --memory-size 256 || \
aws lambda update-function-code \
  --function-name cloudstore-upload-file \
  --zip-file fileb://upload-file.zip \
  --region $REGION

# Deploy delete function
aws lambda create-function \
  --function-name cloudstore-delete-file \
  --runtime nodejs18.x \
  --role $LAMBDA_ROLE_ARN \
  --handler delete-file.handler \
  --zip-file fileb://delete-file.zip \
  --environment Variables="{S3_BUCKET_NAME=$BUCKET_NAME,DYNAMODB_TABLE_NAME=cloudstore-files}" \
  --region $REGION \
  --timeout 30 \
  --memory-size 256 || \
aws lambda update-function-code \
  --function-name cloudstore-delete-file \
  --zip-file fileb://delete-file.zip \
  --region $REGION

# Deploy list function
aws lambda create-function \
  --function-name cloudstore-list-files \
  --runtime nodejs18.x \
  --role $LAMBDA_ROLE_ARN \
  --handler list-files.handler \
  --zip-file fileb://list-files.zip \
  --environment Variables="{S3_BUCKET_NAME=$BUCKET_NAME,DYNAMODB_TABLE_NAME=cloudstore-files}" \
  --region $REGION \
  --timeout 30 \
  --memory-size 256 || \
aws lambda update-function-code \
  --function-name cloudstore-list-files \
  --zip-file fileb://list-files.zip \
  --region $REGION

echo "🧹 Cleaning up deployment packages..."
rm -f *.zip

echo "✅ Lambda functions deployed successfully!"
echo "📋 Functions created:"
echo "  - cloudstore-upload-file"
echo "  - cloudstore-delete-file" 
echo "  - cloudstore-list-files"
