// CloudStore AWS Configuration for Amplify v6
const awsconfig = {
  Auth: {
    Cognito: {
      region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
      // TODO: Replace with your actual Cognito User Pool ID
      userPoolId: process.env.REACT_APP_USER_POOL_ID || "ap-south-1_XXXXXXXXX",
      // TODO: Replace with your actual Cognito User Pool Client ID
      userPoolClientId: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID || "xxxxxxxxxxxxxxxxxxxxxxxxxx",
      loginWith: {
        email: true,
        username: false,
        phone: false,
      },
      signUpVerificationMethod: "code",
      userAttributes: {
        email: {
          required: true,
        },
        name: {
          required: true,
        },
      },
      allowGuestAccess: true,
      passwordFormat: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireNumbers: true,
        requireSpecialCharacters: true,
      },
    },
  },
  API: {
    REST: {
      "cloudstore-api": {
        // TODO: Replace with your actual API Gateway endpoint
        endpoint:
          process.env.REACT_APP_API_URL || "https://YOUR_API_GATEWAY_ID.execute-api.YOUR_REGION.amazonaws.com/YOUR_STAGE",
        region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
      },
    },
  },
  Storage: {
    S3: {
      // TODO: Replace with your actual S3 bucket name
      bucket: process.env.REACT_APP_S3_BUCKET || "your-bucket-name",
      region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
    },
  },
}

export default awsconfig
