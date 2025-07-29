// CloudStore AWS Configuration for Amplify v6
const awsconfig = {
  Auth: {
    Cognito: {
      region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
      userPoolId: process.env.REACT_APP_USER_POOL_ID || "ap-south-1_XXXXXXXXX",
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
        endpoint:
          process.env.REACT_APP_API_URL || "https://ktomc77pg3.execute-api.ap-south-1.amazonaws.com/newstagefirst",
        region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
      },
    },
  },
  Storage: {
    S3: {
      bucket: process.env.REACT_APP_S3_BUCKET || "cloudstore-users-files",
      region: process.env.REACT_APP_AWS_REGION || "ap-south-1",
    },
  },
}

export default awsconfig
