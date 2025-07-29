#!/bin/bash

# CloudStore Cognito Setup Script
# This script creates AWS Cognito User Pool and User Pool Client

set -e

# Configuration
REGION=${AWS_REGION:-"ap-south-1"}
USER_POOL_NAME=${USER_POOL_NAME:-"cloudstore-users"}
CLIENT_NAME=${CLIENT_NAME:-"cloudstore-web-client"}

echo "🚀 Setting up AWS Cognito for CloudStore..."
echo "Region: $REGION"
echo "User Pool Name: $USER_POOL_NAME"

# 1. Create Cognito User Pool
echo "👥 Creating Cognito User Pool..."

USER_POOL_RESULT=$(aws cognito-idp create-user-pool \
    --pool-name "$USER_POOL_NAME" \
    --policies 'PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true,RequireSymbols=true}' \
    --auto-verified-attributes email \
    --username-attributes email \
    --verification-message-template 'DefaultEmailOption=CONFIRM_WITH_CODE,EmailMessage=Your CloudStore verification code is {####},EmailSubject=CloudStore - Verify your email' \
    --admin-create-user-config 'AllowAdminCreateUserOnly=false' \
    --user-pool-tags 'Project=CloudStore,Environment=Production' \
    --region "$REGION" \
    --output json)

USER_POOL_ID=$(echo "$USER_POOL_RESULT" | jq -r '.UserPool.Id')

echo "✅ User Pool created: $USER_POOL_ID"

# 2. Create User Pool Client
echo "📱 Creating User Pool Client..."

CLIENT_RESULT=$(aws cognito-idp create-user-pool-client \
    --user-pool-id "$USER_POOL_ID" \
    --client-name "$CLIENT_NAME" \
    --no-generate-secret \
    --explicit-auth-flows "ALLOW_USER_SRP_AUTH" "ALLOW_REFRESH_TOKEN_AUTH" "ALLOW_USER_PASSWORD_AUTH" \
    --supported-identity-providers "COGNITO" \
    --read-attributes "email" "name" "email_verified" \
    --write-attributes "email" "name" \
    --refresh-token-validity 30 \
    --access-token-validity 60 \
    --id-token-validity 60 \
    --token-validity-units 'AccessToken=minutes,IdToken=minutes,RefreshToken=days' \
    --prevent-user-existence-errors "ENABLED" \
    --region "$REGION" \
    --output json)

CLIENT_ID=$(echo "$CLIENT_RESULT" | jq -r '.UserPoolClient.ClientId')

echo "✅ User Pool Client created: $CLIENT_ID"

# 3. Update environment file
echo "📝 Updating environment configuration..."

cat > ../.env << EOF
# CloudStore Environment Configuration

# API Configuration
REACT_APP_API_URL=https://ktomc77pg3.execute-api.ap-south-1.amazonaws.com/newstagefirst

# AWS Configuration
REACT_APP_AWS_REGION=$REGION
REACT_APP_S3_BUCKET=cloudstore-users-files

# Cognito Configuration
REACT_APP_USER_POOL_ID=$USER_POOL_ID
REACT_APP_USER_POOL_WEB_CLIENT_ID=$CLIENT_ID

# Development
REACT_APP_ENV=production
EOF

echo "✅ Cognito setup complete!"
echo ""
echo "📋 Configuration Details:"
echo "User Pool ID: $USER_POOL_ID"
echo "Client ID: $CLIENT_ID"
echo "Region: $REGION"
echo ""
echo "📋 Next steps:"
echo "1. The .env file has been updated with Cognito configuration"
echo "2. Restart your React development server"
echo "3. Test user registration and login functionality"
echo "4. Users will receive email verification codes for signup"
