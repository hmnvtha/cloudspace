# CloudStore - AWS Cloud Storage Application

> **Portfolio Project**: A full-stack cloud storage application showcasing modern web development and AWS cloud architecture.

## 🎯 Project Overview

CloudStore is a comprehensive cloud storage solution built with modern web technologies and AWS serverless architecture. This project demonstrates expertise in full-stack development, cloud computing, and scalable application design.

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────┐    ┌─────────────────┐
│   React.js      │───▶│ API Gateway  │───▶│ Lambda Functions│
│   Frontend      │    │              │    │                 │
└─────────────────┘    └──────────────┘    └─────────────────┘
         │                       │                    │
         │                       │                    ▼
         │                       │            ┌─────────────────┐
         │                       │            │   DynamoDB      │
         │                       │            │   (Metadata)    │
         │                       │            └─────────────────┘
         │                       │                    │
         ▼                       │                    ▼
┌─────────────────┐              │            ┌─────────────────┐
│ AWS Cognito     │              │            │      S3         │
│ Authentication  │              │            │ (File Storage)  │
└─────────────────┘              │            └─────────────────┘
                                 │                    │
                                 ▼                    ▼
                         ┌──────────────┐    ┌─────────────────┐
                         │ CloudWatch   │    │   S3 Triggers   │
                         │ (Monitoring) │    │ (Event Driven)  │
                         └──────────────┘    └─────────────────┘
```

## 🛠️ Tech Stack

- **Frontend:** - React.js, Lucide Icons, Amplify
- **Backend:** - AWS Lambda, API Gateway, DynamoDB
- **Auth & Storage:** - AWS Cognito, AWS S3
- **DevOps:** - Git, AWS CLI, CloudFormation, CloudWatch
- **Tools:** - Postman, VS Code


## 🚀 Key Features

- **🔐 User Auth:** - Sign up, login, password reset (via Cognito)
- **📂 File Upload:** - Drag & drop, upload progress
- **📜 Metadata:** - Stored in DynamoDB
- **⬇️ Download/Delete:** - Secure via pre-signed S3 URLs
- **Responsive Design**


## 📊 Technical Highlights

- **Serverless architecture:** cost-effective, auto-scalable
- RESTful APIs with API Gateway + Lambda
- Event-driven triggers via S3
- Real-time logging with CloudWatch
- Clean, modular React code using Hooks


## Application Flow

1. **User Registration/Login** → AWS Cognito authentication
2. **File Upload** → React frontend → API Gateway → Lambda → S3
3. **File Processing** → S3 trigger → Lambda → DynamoDB metadata update
4. **File Listing** → Lambda → DynamoDB query → Frontend display
5. **File Download** → Pre-signed URL generation → Direct S3 access


## 📈 Learning outcomes

- **Full-stack development** with modern technologies
- **Cloud architecture** design and implementation
- **Problem-solving** and debugging capabilities
- **Code organization** and maintainability
- **Documentation** and technical communication
- **Security awareness** and implementation
- **Performance optimization** techniques
- **Industry best practices** and standards


## 💼 About the Developer

**HemNaveetha** -  Passionate about problem-solving, critical thinking, and exploring new technologies. Proficient in Java and MySQL, with growing expertise in cloud computing and backend development.

- 📧 **Email**: hemnaveetha@gmail.com


