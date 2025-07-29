# AWS Cloud Storage App

A React-based cloud storage application built with Create React App, featuring AWS Cognito authentication and S3 file storage.

## 🚀 Features

- **User Authentication**: AWS Cognito integration for secure user registration and login
- **File Management**: Upload, download, and delete files using AWS S3
- **Responsive Design**: Built with Tailwind CSS and Radix UI components
- **Modern UI**: Dark/light theme support with beautiful components
- **AWS Integration**: Full AWS ecosystem integration (Cognito, S3, Lambda)

## 🛠️ Tech Stack

- **Frontend**: React 18, Create React App
- **Styling**: Tailwind CSS, Radix UI
- **Authentication**: AWS Cognito
- **Storage**: AWS S3
- **Build Tool**: CRACO for configuration
- **State Management**: React Hooks

## 📦 Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd awscloud
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Update `.env` with your AWS credentials:
```env
REACT_APP_AWS_REGION=your-aws-region
REACT_APP_USER_POOL_ID=your-user-pool-id
REACT_APP_USER_POOL_WEB_CLIENT_ID=your-user-pool-client-id
REACT_APP_S3_BUCKET=your-s3-bucket-name
```

## 🏃‍♂️ Running the App

```bash
npm start
```

The app will run on `http://localhost:3000`

## 🏗️ Building for Production

```bash
npm run build
```

## 🔧 AWS Setup

The project includes setup scripts for AWS infrastructure:

- `aws-config/setup-cognito.ps1` - Sets up Cognito User Pool
- `aws-config/setup-infrastructure.sh` - Sets up S3 and Lambda functions

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Page components (Login, Signup, Dashboard)
├── hooks/              # Custom React hooks
├── lib/                # Utility functions
├── services/           # API and authentication services
└── styles/             # CSS styles
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues, please check the troubleshooting guide or open an issue on GitHub.
