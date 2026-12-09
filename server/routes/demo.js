import express from "express";
import Budget from "../models/Budget.js";
import Goal from "../models/Goal.js";
import Notification from "../models/Notification.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

function monthsAgoDate(monthsAgo, day) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, Math.min(day, 28)));
}

router.post("/seed", async (req, res, next) => {
  try {
    const existingCount = await Transaction.countDocuments({ userId: req.userId });
    if (existingCount > 0 && req.body.force !== true) {
      return res.status(409).json({
        error: "You already have transactions. Pass force: true to add sample data anyway.",
      });
    }

    const currentMonth = new Date().toISOString().slice(0, 7);

    const sampleTransactions = [
      { type: "income", title: "Monthly Tech Salary", category: "Salary", amount: 85000, date: monthsAgoDate(0, 1), paymentMethod: "Bank Transfer" },
      { type: "income", title: "Freelance UI Project", category: "Freelance", amount: 18500, date: monthsAgoDate(0, 5), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Apartment Rent", category: "Rent", amount: 22000, date: monthsAgoDate(0, 2), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Weekly Groceries & FreshMart", category: "Food", amount: 4650, date: monthsAgoDate(0, 3), paymentMethod: "UPI" },
      { type: "expense", title: "Electricity & Fiber Internet", category: "Bills", amount: 3150, date: monthsAgoDate(0, 4), paymentMethod: "UPI" },
      { type: "expense", title: "Metro Pass & Fuel", category: "Travel", amount: 2800, date: monthsAgoDate(0, 5), paymentMethod: "Card" },
      { type: "expense", title: "Streaming & Cloud Subscriptions", category: "Subscriptions", amount: 1299, date: monthsAgoDate(0, 6), paymentMethod: "Card" },
      { type: "expense", title: "Dinner with Friends", category: "Entertainment", amount: 2450, date: monthsAgoDate(0, 6), paymentMethod: "UPI" },

      { type: "income", title: "Monthly Tech Salary", category: "Salary", amount: 85000, date: monthsAgoDate(1, 1), paymentMethod: "Bank Transfer" },
      { type: "income", title: "Dividend Payout", category: "Investments", amount: 4200, date: monthsAgoDate(1, 15), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Apartment Rent", category: "Rent", amount: 22000, date: monthsAgoDate(1, 2), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Groceries & Dining", category: "Food", amount: 8900, date: monthsAgoDate(1, 10), paymentMethod: "UPI" },
      { type: "expense", title: "Weekend Trip Flight", category: "Travel", amount: 9400, date: monthsAgoDate(1, 18), paymentMethod: "Card" },
      { type: "expense", title: "Running Shoes & Apparel", category: "Shopping", amount: 5200, date: monthsAgoDate(1, 21), paymentMethod: "Card" },
      { type: "expense", title: "Utilities & Mobile", category: "Bills", amount: 3100, date: monthsAgoDate(1, 7), paymentMethod: "UPI" },

      { type: "income", title: "Monthly Tech Salary", category: "Salary", amount: 82000, date: monthsAgoDate(2, 1), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Apartment Rent", category: "Rent", amount: 22000, date: monthsAgoDate(2, 2), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Groceries & Coffee", category: "Food", amount: 7800, date: monthsAgoDate(2, 12), paymentMethod: "UPI" },
      { type: "expense", title: "Health Checkup", category: "Health", amount: 3600, date: monthsAgoDate(2, 14), paymentMethod: "Card" },
      { type: "expense", title: "Online Course Bundle", category: "Education", amount: 4500, date: monthsAgoDate(2, 19), paymentMethod: "Card" },

      { type: "income", title: "Monthly Tech Salary", category: "Salary", amount: 82000, date: monthsAgoDate(3, 1), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Apartment Rent", category: "Rent", amount: 22000, date: monthsAgoDate(3, 2), paymentMethod: "Bank Transfer" },
      { type: "expense", title: "Groceries & Dining", category: "Food", amount: 8400, date: monthsAgoDate(3, 9), paymentMethod: "UPI" },
      { type: "expense", title: "Electronics & Desk Setup", category: "Shopping", amount: 11200, date: monthsAgoDate(3, 16), paymentMethod: "Card" },
    ];

    await Transaction.insertMany(sampleTransactions.map((t) => ({ ...t, userId: req.userId })));

    await User.findByIdAndUpdate(req.userId, { monthlyBudget: 50000 });

    const sampleBudgets = [
      { category: "Overall", limit: 50000, alertThreshold: 80 },
      { category: "Food", limit: 10000, alertThreshold: 80 },
      { category: "Rent", limit: 22000, alertThreshold: 90 },
      { category: "Travel", limit: 6000, alertThreshold: 80 },
      { category: "Entertainment", limit: 4000, alertThreshold: 75 },
    ];

    for (const b of sampleBudgets) {
      await Budget.findOneAndUpdate(
        { userId: req.userId, category: b.category, month: currentMonth },
        { $set: { limit: b.limit, alertThreshold: b.alertThreshold } },
        { upsert: true }
      );
    }

    const goalCount = await Goal.countDocuments({ userId: req.userId });
    if (goalCount === 0) {
      await Goal.insertMany([
        {
          userId: req.userId,
          title: "Emergency Fund (6 Months)",
          category: "Emergency Fund",
          targetAmount: 300000,
          currentAmount: 165000,
          targetDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
          status: "active",
          notes: "Liquid high-yield savings buffer",
          contributions: [{ amount: 165000, note: "Initial reserve", date: new Date() }],
        },
        {
          userId: req.userId,
          title: "Japan Autumn Trip",
          category: "Travel",
          targetAmount: 150000,
          currentAmount: 92000,
          targetDate: new Date(Date.now() + 240 * 24 * 60 * 60 * 1000),
          status: "active",
          notes: "Flights, hotels & JR pass",
          contributions: [{ amount: 92000, note: "Monthly travel fund", date: new Date() }],
        },
        {
          userId: req.userId,
          title: "MacBook Pro Upgrade",
          category: "Gadgets",
          targetAmount: 180000,
          currentAmount: 180000,
          targetDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          status: "completed",
          notes: "Workstation upgrade goal",
          contributions: [{ amount: 180000, note: "Goal completed", date: new Date() }],
        },
      ]);
    }

    await Notification.create({
      userId: req.userId,
      type: "system",
      severity: "info",
      title: "Sample Financial Data Loaded",
      message: "4 months of income, expenses, budgets, and savings goals have been added to your account.",
      link: "/insights",
    });

    res.status(201).json({ message: "Sample data seeded successfully." });
  } catch (err) {
    next(err);
  }
});

export default router;
