# CloudStore AWS Infrastructure Setup (PowerShell)
# This script creates all necessary AWS resources for the CloudStore application

param(
    [string]$Region = "us-east-1",
    [string]$BucketName = "cloudstore-files-$(Get-Random)",
    [string]$TableName = "cloudstore-files",
    [string]$LambdaRoleName = "cloudstore-lambda-role"
)

Write-Host "🚀 Setting up CloudStore AWS Infrastructure..." -ForegroundColor Green
Write-Host "Region: $Region" -ForegroundColor Yellow
Write-Host "S3 Bucket: $BucketName" -ForegroundColor Yellow
Write-Host "DynamoDB Table: $TableName" -ForegroundColor Yellow

try {
    # 1. Create S3 Bucket
    Write-Host "📦 Creating S3 bucket..." -ForegroundColor Blue
    aws s3 mb "s3://$BucketName" --region $Region
    
    # Configure S3 bucket CORS
    aws s3api put-bucket-cors --bucket $BucketName --cors-configuration file://s3-cors-config.json
    
    # 2. Create DynamoDB Table
    Write-Host "🗄️ Creating DynamoDB table..." -ForegroundColor Blue
    aws dynamodb create-table `
        --table-name $TableName `
        --attribute-definitions `
            AttributeName=userId,AttributeType=S `
            AttributeName=fileId,AttributeType=S `
        --key-schema `
            AttributeName=userId,KeyType=HASH `
            AttributeName=fileId,KeyType=RANGE `
        --billing-mode PAY_PER_REQUEST `
        --region $Region
    
    # 3. Create IAM Role for Lambda
    Write-Host "🔐 Creating IAM role for Lambda..." -ForegroundColor Blue
    aws iam create-role `
        --role-name $LambdaRoleName `
        --assume-role-policy-document file://lambda-trust-policy.json
    
    # Attach policies to the role
    aws iam attach-role-policy `
        --role-name $LambdaRoleName `
        --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
    
    aws iam attach-role-policy `
        --role-name $LambdaRoleName `
        --policy-arn "arn:aws:iam::aws:policy/AmazonS3FullAccess"
    
    aws iam attach-role-policy `
        --role-name $LambdaRoleName `
        --policy-arn "arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess"
    
    # Wait for role to be created
    Start-Sleep -Seconds 10
    
    # 4. Get Role ARN
    $RoleArn = (aws iam get-role --role-name $LambdaRoleName --query 'Role.Arn' --output text)
    Write-Host "Lambda Role ARN: $RoleArn" -ForegroundColor Yellow
    
    # 5. Create environment files
    Write-Host "📝 Creating environment configuration..." -ForegroundColor Blue
    
    # Backend .env
    $BackendEnvContent = @"
AWS_REGION=$Region
S3_BUCKET_NAME=$BucketName
DYNAMODB_TABLE_NAME=$TableName
LAMBDA_ROLE_ARN=$RoleArn
"@
    
    $BackendEnvContent | Out-File -FilePath "..\backend\.env" -Encoding UTF8
    
    # Frontend .env
    $FrontendEnvContent = @"
REACT_APP_API_URL=https://your-api-id.execute-api.$Region.amazonaws.com/dev
REACT_APP_AWS_REGION=$Region
REACT_APP_S3_BUCKET=$BucketName
"@
    
    $FrontendEnvContent | Out-File -FilePath "..\.env" -Encoding UTF8
    
    Write-Host "✅ AWS Infrastructure setup complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "1. Wait a few minutes for resources to be fully created"
    Write-Host "2. Deploy Lambda functions: cd backend/lambda; .\deploy.ps1"
    Write-Host "3. Run API Gateway setup: .\api-gateway-setup.ps1"
    Write-Host "4. Update REACT_APP_API_URL in .env with your actual API Gateway endpoint"
    
} catch {
    Write-Host "Error occurred: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
