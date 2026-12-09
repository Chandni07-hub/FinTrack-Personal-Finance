# FinTrack – Personal Finance Tracker

FinTrack is a full-stack personal finance management application designed to help users manage their money more effectively. It provides a centralized platform to track income and expenses, manage budgets, monitor savings goals, and understand financial activities.

## 🚀 Features

- **Transaction Management:** Track and organize income and expenses.
- **Budget Management:** Create and monitor personal budgets.
- **Savings Goals:** Set financial goals and track progress.
- **Analytics Dashboard:** Understand spending patterns through financial analytics.
- **Financial Reports:** View financial summaries and reports.
- **Notifications:** Receive application notifications.
- **Authentication:** Backend includes authentication-related functionality.
- **Feedback Management:** Includes a dedicated feedback module.

## 🛠️ Tech Stack

**Frontend**
- JavaScript
- Vite
- HTML
- CSS

**Backend**
- Node.js
- JavaScript
- REST API architecture

**Database**
- MongoDB

## 📁 Project Structure

```text
FinTrack-Personal-Finance/
│
├── client/
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   │   ├── analytics.js
│   │   ├── auth.js
│   │   ├── budgets.js
│   │   ├── feedback.js
│   │   ├── goals.js
│   │   ├── notifications.js
│   │   ├── reports.js
│   │   └── transactions.js
│   └── server.js
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/FinTrack-Personal-Finance.git
```

### 2. Navigate to the project

```bash
cd FinTrack-Personal-Finance
```

### 3. Setup the backend

```bash
cd server
npm install
```

Configure the required environment variables in your server `.env` file according to the backend configuration.

Start the backend:

```bash
npm run dev
```

### 4. Setup the frontend

Open a new terminal:

```bash
cd FinTrack-Personal-Finance/client
npm install
```

Start the frontend:

```bash
npm run dev
```

### 5. Open the application

Open the local URL displayed by Vite in your browser.

## 🗄️ Database

FinTrack uses MongoDB to store application data. Make sure MongoDB is running and the database connection is configured correctly in the backend environment.

## 🔐 Environment Variables

Keep sensitive configuration in `.env` files. Never commit database credentials, API keys, or authentication secrets to GitHub.

## 📸 Screenshots

Add screenshots of your application here to demonstrate the dashboard, transactions, budgets, analytics, and other features.

## 🎯 Project Objective

The main objective of FinTrack is to make personal financial management easier by bringing important financial activities into one application. It helps users organize their expenses, monitor budgets, and stay informed about their financial progress.

## 👩‍💻 Author

**Chandni Kumari**

Computer Science Engineering Student

GitHub: [Chandni07-hub](https://github.com/Chandni07-hub)
---

⭐ If you find this project useful, consider giving it a star!
:::Note: This README is based on the visible project structure. Before publishing, confirm the authentication flow, frontend framework, and exact environment variable names against your code.