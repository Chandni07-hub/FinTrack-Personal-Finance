# FinTrack — Full-Stack Personal Finance Management System

A standalone full-stack personal finance and expense tracking web application built with **React**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB**.

## Features

- **Secure Authentication**: JWT-based signup, sign-in, profile management, and password hashing with `bcryptjs`.
- **Interactive Dashboard**: Real-time KPIs (Net Balance, Monthly Income, Monthly Expenses, Budget Status), 6-month Income vs. Expense bar chart, category doughnut chart, smart insights, and quick budget controls.
- **Income & Expense Tracking**: Full CRUD ledger with search, type/category/payment-method/date filtering, sorting, pagination, notes, and recurring flags.
- **Smart Budgets**: Overall monthly cap plus per-category monthly budgets with customizable alert thresholds.
- **Savings Goals**: Create target goals, track progress, add/withdraw contributions, and view suggested monthly savings.
- **Analytics & Charts**: Multi-month cash flow trends, daily spending velocity, category breakdown, payment method split, and top expenses using `Chart.js`.
- **Automated Notifications**: Proactive warnings when budgets approach or exceed thresholds, large expense alerts, and goal milestone/completion alerts.
- **PDF, Excel & CSV Reports**: Server-generated multi-sheet Excel (`.xlsx`), formatted PDF statements (`pdfkit`), and CSV exports with date/type/category filters.
- **Dark & Light Mode**: Persistent theme support across public and authenticated views.

## Project Structure

- `server/` — Express.js REST API, Mongoose models, JWT auth middleware, notification engine, and PDF/Excel report generators.
- `client/` — React 19 + Vite + Tailwind CSS v4 frontend application.

## Prerequisites

- Node.js v18+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string in `server/.env`)

## Running Locally

1. **Install dependencies** (if not already installed):
   ```bash
   npm run install:all
   ```
2. **Configure environment** (`server/.env`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/expense_tracker
   JWT_SECRET=your_secret_here
   CLIENT_URL=http://localhost:5173
   ```
3. **Start the backend** (port `5000`):
   ```bash
   npm run dev:server
   ```
4. **Start the frontend** (port `5173`):
   ```bash
   npm run dev:client
   ```
5. Open `http://localhost:5173` in your browser.
