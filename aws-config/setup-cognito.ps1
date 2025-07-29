# CloudStore Cognito Setup Script (PowerShell)
# This script creates AWS Cognito User Pool and User Pool Client

param(
    [string]$Region = "ap-south-1",
    [string]$UserPoolName = "cloudstore-users",
    [string]$ClientName = "cloudstore-web-client"
)

Write-Host "🚀 Setting up AWS Cognito for CloudStore..." -ForegroundColor Green
Write-Host "Region: $Region" -ForegroundColor Yellow
Write-Host "User Pool Name: $UserPoolName" -ForegroundColor Yellow

try {
    # 1. Create Cognito User Pool
    Write-Host "👥 Creating Cognito User Pool..." -ForegroundColor Blue
    
    $userPoolResult = aws cognito-idp create-user-pool `
        --pool-name $UserPoolName `
        --policies "PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true,RequireSymbols=true}" `
        --auto-verified-attributes email `
        --username-attributes email `
        --verification-message-template "DefaultEmailOption=CONFIRM_WITH_CODE,EmailMessage=Your CloudStore verification code is {####},EmailSubject=CloudStore - Verify your email" `
        --admin-create-user-config "AllowAdminCreateUserOnly=false" `
        --user-pool-tags "Project=CloudStore,Environment=Production" `
        --region $Region `
        --output json

    $userPool = $userPoolResult | ConvertFrom-Json
    $userPoolId = $userPool.UserPool.Id
    
    Write-Host "✅ User Pool created: $userPoolId" -ForegroundColor Green

    # 2. Create User Pool Client
    Write-Host "📱 Creating User Pool Client..." -ForegroundColor Blue
    
    $clientResult = aws cognito-idp create-user-pool-client `
        --user-pool-id $userPoolId `
        --client-name $ClientName `
        --no-generate-secret `
        --explicit-auth-flows "ALLOW_USER_SRP_AUTH" "ALLOW_REFRESH_TOKEN_AUTH" "ALLOW_USER_PASSWORD_AUTH" `
        --supported-identity-providers "COGNITO" `
        --read-attributes "email" "name" "email_verified" `
        --write-attributes "email" "name" `
        --refresh-token-validity 30 `
        --access-token-validity 60 `
        --id-token-validity 60 `
        --token-validity-units "AccessToken=minutes,IdToken=minutes,RefreshToken=days" `
        --prevent-user-existence-errors "ENABLED" `
        --region $Region `
        --output json

    $client = $clientResult | ConvertFrom-Json
    $clientId = $client.UserPoolClient.ClientId
    
    Write-Host "✅ User Pool Client created: $clientId" -ForegroundColor Green

    # 3. Update environment files
    Write-Host "📝 Updating environment configuration..." -ForegroundColor Blue
    
    # Update .env file
    $envContent = @"
# CloudStore Environment Configuration

# API Configuration
REACT_APP_API_URL=https://ktomc77pg3.execute-api.ap-south-1.amazonaws.com/newstagefirst

# AWS Configuration
REACT_APP_AWS_REGION=$Region
REACT_APP_S3_BUCKET=cloudstore-users-files

# Cognito Configuration
REACT_APP_USER_POOL_ID=$userPoolId
REACT_APP_USER_POOL_WEB_CLIENT_ID=$clientId

# Development
REACT_APP_ENV=production
"@
    
    $envContent | Out-File -FilePath "..\.env" -Encoding UTF8
    
    Write-Host "✅ Cognito setup complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 Configuration Details:" -ForegroundColor Cyan
    Write-Host "User Pool ID: $userPoolId" -ForegroundColor White
    Write-Host "Client ID: $clientId" -ForegroundColor White
    Write-Host "Region: $Region" -ForegroundColor White
    Write-Host ""
    Write-Host "📋 Next steps:" -ForegroundColor Cyan
    Write-Host "1. The .env file has been updated with Cognito configuration"
    Write-Host "2. Restart your React development server"
    Write-Host "3. Test user registration and login functionality"
    Write-Host "4. Users will receive email verification codes for signup"
    
} catch {
    Write-Host "❌ Cognito setup failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
