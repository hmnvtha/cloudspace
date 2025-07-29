# CloudStore - AWS Cognito Configuration

This error occurs because the AWS Cognito User Pool Client doesn't exist or the configuration is incorrect.

## Quick Fix Options:

### Option 1: Set Environment Variables
Create a `.env` file in your project root with your actual AWS Cognito values:

```env
REACT_APP_AWS_REGION=your-aws-region
REACT_APP_USER_POOL_ID=your-user-pool-id
REACT_APP_USER_POOL_WEB_CLIENT_ID=your-user-pool-client-id
```

### Option 2: Run Cognito Setup Script
Execute the PowerShell script to create new Cognito resources:

```powershell
cd aws-config
.\setup-cognito.ps1 -Region "ap-south-1"
```

### Option 3: Update aws-exports.js Directly
Replace the placeholder values in `src/aws-exports.js` with your actual Cognito values.

## To get your Cognito values:

1. Go to AWS Console > Cognito
2. Select your User Pool
3. Copy the User Pool ID
4. Go to "App integration" tab
5. Copy the Client ID

## Current Issue:
The configuration is using placeholder values:
- User Pool ID: "ap-south-1_XXXXXXXXX" 
- Client ID: "xxxxxxxxxxxxxxxxxxxxxxxxxx"

Replace these with your actual AWS Cognito values.
