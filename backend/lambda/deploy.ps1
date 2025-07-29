# CloudStore Lambda Deployment Script (PowerShell)
# This script deploys Lambda functions for file operations

param(
    [string]$Region = "us-east-1",
    [string]$BucketName,
    [string]$TableName = "cloudstore-files",
    [string]$RoleArn
)

Write-Host "🚀 Starting CloudStore Lambda deployment..." -ForegroundColor Green

# Load environment variables from .env file if it exists
$envFile = "..\\.env"
if (Test-Path $envFile) {
    Write-Host "📄 Loading environment variables from .env" -ForegroundColor Blue
    Get-Content $envFile | Where-Object { $_ -notmatch '^#' -and $_ -match '=' } | ForEach-Object {
        $key, $value = $_ -split '=', 2
        [Environment]::SetEnvironmentVariable($key, $value, 'Process')
    }
    
    # Update parameters from environment variables
    if (!$BucketName) { $BucketName = $env:S3_BUCKET_NAME }
    if (!$RoleArn) { $RoleArn = $env:LAMBDA_ROLE_ARN }
    if ($env:AWS_REGION) { $Region = $env:AWS_REGION }
    if ($env:DYNAMODB_TABLE_NAME) { $TableName = $env:DYNAMODB_TABLE_NAME }
}

if (!$RoleArn) {
    Write-Host "❌ Error: LAMBDA_ROLE_ARN is required" -ForegroundColor Red
    Write-Host "Please set it in the .env file or pass as parameter" -ForegroundColor Yellow
    Write-Host "Expected .env file location: $envFile" -ForegroundColor Yellow
    exit 1
}

Write-Host "📊 Configuration:" -ForegroundColor Yellow
Write-Host "   Region: $Region" -ForegroundColor White
Write-Host "   S3 Bucket: $BucketName" -ForegroundColor White  
Write-Host "   DynamoDB Table: $TableName" -ForegroundColor White
Write-Host "   Role ARN: $RoleArn" -ForegroundColor White

try {
    Write-Host "📦 Installing Lambda dependencies..." -ForegroundColor Blue
    npm install
    
    Write-Host "📁 Creating deployment packages..." -ForegroundColor Blue
    
    # Create temporary directory for deployments
    $tempDir = ".\temp-deploy"
    if (Test-Path $tempDir) {
        Remove-Item $tempDir -Recurse -Force
    }
    New-Item -ItemType Directory -Path $tempDir | Out-Null
    
    # List of Lambda functions to deploy
    $functions = @(
        @{
            name = "cloudstore-upload-file"
            file = "upload-file.js"
            handler = "upload-file.handler"
            description = "Upload files to S3 bucket"
        },
        @{
            name = "cloudstore-delete-file"  
            file = "delete-file.js"
            handler = "delete-file.handler"
            description = "Delete files from S3 bucket"
        },
        @{
            name = "cloudstore-list-files"
            file = "list-files.js" 
            handler = "list-files.handler"
            description = "List user files from DynamoDB"
        }
    )
    
    foreach ($func in $functions) {
        Write-Host "📦 Deploying $($func.name)..." -ForegroundColor Cyan
        
        # Create function directory
        $funcDir = Join-Path $tempDir $func.name
        New-Item -ItemType Directory -Path $funcDir | Out-Null
        
        # Copy function file and node_modules
        Copy-Item $func.file -Destination $funcDir
        Copy-Item "package.json" -Destination $funcDir
        Copy-Item "node_modules" -Destination $funcDir -Recurse
        
        # Create ZIP file
        $zipFile = "$($func.name).zip"
        $zipPath = Join-Path (Get-Location) $zipFile
        
        # Remove existing zip file if it exists
        if (Test-Path $zipPath) {
            Remove-Item $zipPath
        }
        
        # Create zip archive
        Push-Location $funcDir
        Compress-Archive -Path "." -DestinationPath $zipPath
        Pop-Location
        
        # Check if function exists
        $functionExists = $false
        try {
            aws lambda get-function --function-name $func.name --region $Region 2>$null
            $functionExists = $true
        } catch {
            $functionExists = $false
        }
        
        if ($functionExists) {
            Write-Host "   Updating existing function..." -ForegroundColor Yellow
            aws lambda update-function-code `
                --function-name $func.name `
                --zip-file "fileb://$zipFile" `
                --region $Region
                
            aws lambda update-function-configuration `
                --function-name $func.name `
                --handler $func.handler `
                --runtime nodejs18.x `
                --environment "Variables={S3_BUCKET_NAME=$BucketName,DYNAMODB_TABLE_NAME=$TableName,AWS_REGION=$Region}" `
                --region $Region
        } else {
            Write-Host "   Creating new function..." -ForegroundColor Green
            aws lambda create-function `
                --function-name $func.name `
                --runtime nodejs18.x `
                --role $RoleArn `
                --handler $func.handler `
                --zip-file "fileb://$zipFile" `
                --description $func.description `
                --timeout 30 `
                --memory-size 256 `
                --environment "Variables={S3_BUCKET_NAME=$BucketName,DYNAMODB_TABLE_NAME=$TableName,AWS_REGION=$Region}" `
                --region $Region
        }
        
        # Clean up zip file
        Remove-Item $zipPath
    }
    
    # Clean up temporary directory
    Remove-Item $tempDir -Recurse -Force
    
    Write-Host "✅ All Lambda functions deployed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 Next steps:" -ForegroundColor Cyan
    Write-Host "1. Set up API Gateway: cd ..\..\aws-config && .\api-gateway-setup.ps1"
    Write-Host "2. Test your functions in the AWS Lambda console"
    Write-Host "3. Update your React app's .env file with the API Gateway URL"
    
} catch {
    Write-Host "❌ Deployment failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
