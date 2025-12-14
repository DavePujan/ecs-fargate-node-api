# Deploying a Node.js Application on AWS ECS Fargate

## Project Documentation and Architecture


## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. AWS Services Used](#2-aws-services-used)
- [3. High-Level Architecture Explanation](#3-high-level-architecture-explanation)
- [4. Project Structure](#4-project-structure)
- [5. Application Source Code](#5-application-source-code)
- [6. Docker Configuration](#6-docker-configuration)
- [7. Deployment Process](#7-deployment-process)
- [8. ECS Configuration](#8-ecs-configuration)
- [9. Security Group Configuration](#9-security-group-configuration)
- [10. Accessing the Application](#10-accessing-the-application)
- [11. Logging and Monitoring](#11-logging-and-monitoring)
- [12. Troubleshooting](#12-troubleshooting)
- [13. Security Notes](#13-security-notes)
- [14. Cleanup (Cost Control)](#14-cleanup-cost-control)
- [15. Final Outcome](#15-final-outcome)
- [16. Further Improvements](#16-further-improvements)

---


## Architecture Diagrams

The following diagrams illustrate the overall architecture and request flow of the application deployed on AWS ECS Fargate.

![Diagram](Diagram.png)

---

## 1. Project Overview

This project demonstrates how to deploy a containerized Node.js application on **AWS ECS Fargate** using **Amazon ECR** for image storage and an **Application Load Balancer (ALB)** for public access.

The deployment follows production-style AWS architecture principles, including separation of compute, networking, and load balancing.

---

## 2. AWS Services Used

| Service                   | Purpose                        |
| ------------------------- | ------------------------------ |
| Amazon ECS (Fargate)      | Serverless container execution |
| Amazon ECR                | Docker image repository        |
| Application Load Balancer | Public HTTP entry point        |
| Amazon VPC                | Networking isolation           |
| Security Groups           | Traffic control                |
| Amazon CloudWatch Logs    | Application logging            |

---

## 3. High-Level Architecture Explanation

### Request Flow

1. A user sends an HTTP request to the Application Load Balancer.
2. The ALB listener on port 80 forwards traffic to a target group.
3. The target group routes requests to an ECS task running on Fargate.
4. The container executes the Node.js application.
5. The response is returned through the ALB to the user.

### Logical Flow Diagram

```
User
  |
  v
Application Load Balancer (HTTP :80)
  |
  v
Target Group (IP)
  |
  v
ECS Fargate Task
  |
  v
Docker Container (Node.js API)
```

---

## 4. Project Structure

```
fargate-node-api/
├── index.js
├── package.json
├── Dockerfile
└── README.md
```

---

## 5. Application Source Code

### index.js

```javascript
const express = require("express");
const os = require("os");

const app = express();
const PORT = process.env.PORT || 8080;
const startedAt = new Date();

app.get("/", (req, res) => {
    res.json({
        message: "Hello from AWS Fargate",
        status: "running",
        service: "fargate-node-api",
        environment: process.env.NODE_ENV || "production",
        container: {
            hostname: os.hostname(),
            platform: os.platform(),
            architecture: os.arch()
        },
        uptime_seconds: Math.floor(process.uptime()),
        started_at: startedAt.toISOString(),
        timestamp: new Date().toISOString()
    });
});

app.get("/health", (req, res) => {
    res.status(200).send("OK");
});

app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});
```

---

## 6. Docker Configuration

### Dockerfile

```Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8080

CMD ["node", "index.js"]
```

---

## 7. Deployment Process

### Step 1: Build Docker Image

```bash
docker build -t fargate-node-api .
```

### Step 2: Test Locally

```bash
docker run -p 8080:8080 fargate-node-api
```

---

### Step 3: Push Image to Amazon ECR

#### Authenticate Docker to ECR

```bash
aws ecr get-login-password --region ap-south-1 \
| docker login --username AWS --password-stdin <account-id>.dkr.ecr.ap-south-1.amazonaws.com
```

#### Tag Image

```bash
docker tag fargate-node-api:latest <account-id>.dkr.ecr.ap-south-1.amazonaws.com/fargate-node-api:latest
```

#### Push Image

```bash
docker push <account-id>.dkr.ecr.ap-south-1.amazonaws.com/fargate-node-api:latest
```

---

## 8. ECS Configuration

### ECS Cluster

* Launch type: Fargate
* Cluster name: `fargate-cluster`

### Task Definition

| Parameter      | Value          |
| -------------- | -------------- |
| Launch type    | Fargate        |
| CPU            | 0.25 vCPU      |
| Memory         | 0.5 GB         |
| Container port | 8080           |
| Image          | Amazon ECR URI |

---

### ECS Service

* Service name: `node-service`
* Desired tasks: 1
* Load balancer: Application Load Balancer
* Listener: HTTP (80)
* Target group type: IP
* Health check path: `/`

---

## 9. Security Group Configuration

### Application Load Balancer Security Group

| Type | Port | Source    |
| ---- | ---- | --------- |
| HTTP | 80   | 0.0.0.0/0 |

### ECS Task Security Group

| Type       | Port | Source             |
| ---------- | ---- | ------------------ |
| Custom TCP | 8080 | ALB Security Group |

---

## 10. Accessing the Application

Retrieve the ALB DNS name from:

```
EC2 → Load Balancers → node-alb → DNS name
```

Example:

```
http://node-alb-xxxxxxxx.ap-south-1.elb.amazonaws.com
```

---

## 11. Logging and Monitoring

Logs are automatically streamed to Amazon CloudWatch:

```
/ecs/node-service
```

These logs include:

* Application output
* Startup logs
* Runtime errors
* Health check activity

---

## 12. Troubleshooting

### Task Stops Immediately

* Incorrect container port
* Application crash
* Insufficient IAM permissions

### ALB Returns 503 or 504

* Target group unhealthy
* Security group misconfiguration
* Incorrect health check path

### ECR Authentication Failure

* Invalid AWS credentials
* Incorrect region
* Missing ECR permissions

---

## 13. Security Notes

* ALB DNS names cannot use ACM HTTPS certificates
* HTTPS requires a custom domain name
* HTTP-only access is acceptable for learning and internal use
* For production, use Route 53 and ACM with a verified domain

---

## 14. Cleanup (Cost Control)

To avoid ongoing charges, delete resources in the following order:

1. ECS Service
2. Application Load Balancer
3. Target Group
4. ECS Cluster
5. ECR Repository (optional)

---

## 15. Final Outcome

This project demonstrates:

* Containerized Node.js deployment
* Serverless container execution using ECS Fargate
* Load-balanced application access
* AWS networking and security fundamentals
* Production-style cloud architecture

---

## 16. Further Improvements

* Add HTTPS with a custom domain
* Implement auto scaling
* Introduce CI/CD with GitHub Actions
* Infrastructure as Code using Terraform or CloudFormation
