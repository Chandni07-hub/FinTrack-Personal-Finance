import express from "express";
import Budget from "../models/Budget.js";
import Goal from "../models/Goal.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

function getMonthKeys(monthsBack) {
  const keys = [];
  const now = new Date();
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  return keys;
}

router.get("/overview", async (req, res, next) => {
  try {
    const monthsCount = Math.min(12, Math.max(1, Number(req.query.months) || 6));
    const selectedMonth = /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month
      : new Date().toISOString().slice(0, 7);

    const monthStart = new Date(`${selectedMonth}-01T00:00:00.000Z`);
    const monthEnd = new Date(monthStart);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

    const prevStart = new Date(monthStart);
    prevStart.setUTCMonth(prevStart.getUTCMonth() - 1);

    const monthKeys = getMonthKeys(monthsCount);
    const trendStart = new Date(`${monthKeys[0]}-01T00:00:00.000Z`);

    const [allTx, trendTx, budgets, goals, user] = await Promise.all([
      Transaction.find({ userId: req.userId }).sort({ date: -1 }),
      Transaction.find({ userId: req.userId, date: { $gte: trendStart } }).sort({ date: 1 }),
      Budget.find({ userId: req.userId, month: selectedMonth }),
      Goal.find({ userId: req.userId }),
      User.findById(req.userId),
    ]);

    const currentMonthTx = allTx.filter((t) => {
      const d = new Date(t.date);
      return d >= monthStart && d < monthEnd;
    });

    const prevMonthTx = allTx.filter((t) => {
      const d = new Date(t.date);
      return d >= prevStart && d < monthStart;
    });

    const monthIncome = currentMonthTx
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const monthExpense = currentMonthTx
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const prevMonthExpense = prevMonthTx
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const allTimeIncome = allTx
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const allTimeExpense = allTx
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const overallBudgetDoc = budgets.find((b) => b.category === "Overall");
    const budgetLimit =
      overallBudgetDoc?.limit > 0 ? overallBudgetDoc.limit : Number(user?.monthlyBudget || 0);
    const budgetUsedPercent = budgetLimit > 0 ? Math.round((monthExpense / budgetLimit) * 100) : 0;

    // Monthly trend
    const trendMap = {};
    for (const k of monthKeys) {
      trendMap[k] = { month: k, income: 0, expense: 0, savings: 0 };
    }
    for (const tx of trendTx) {
      const key = new Date(tx.date).toISOString().slice(0, 7);
      if (!trendMap[key]) continue;
      if (tx.type === "income") trendMap[key].income += Number(tx.amount || 0);
      else trendMap[key].expense += Number(tx.amount || 0);
    }
    const monthlyTrend = Object.values(trendMap).map((m) => ({
      ...m,
      savings: m.income - m.expense,
    }));

    // Category breakdowns (within trend window or selected month)
    const expenseCatMap = {};
    const incomeCatMap = {};
    const paymentMap = {};
    for (const tx of currentMonthTx) {
      const amt = Number(tx.amount || 0);
      if (tx.type === "expense") {
        expenseCatMap[tx.category] = (expenseCatMap[tx.category] || 0) + amt;
        paymentMap[tx.paymentMethod || "Other"] = (paymentMap[tx.paymentMethod || "Other"] || 0) + amt;
      } else {
        incomeCatMap[tx.category] = (incomeCatMap[tx.category] || 0) + amt;
      }
    }

    const expenseByCategory = Object.entries(expenseCatMap)
      .map(([category, amount]) => ({
        category,
        amount,
        percent: monthExpense > 0 ? Math.round((amount / monthExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const incomeByCategory = Object.entries(incomeCatMap)
      .map(([category, amount]) => ({
        category,
        amount,
        percent: monthIncome > 0 ? Math.round((amount / monthIncome) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const paymentMethods = Object.entries(paymentMap)
      .map(([method, amount]) => ({ method, amount }))
      .sort((a, b) => b.amount - a.amount);

    // Daily spending in selectedMonth
    const daysInMonth = new Date(
      monthStart.getUTCFullYear(),
      monthStart.getUTCMonth() + 1,
      0
    ).getDate();
    const dailyMap = {};
    for (let d = 1; d <= daysInMonth; d++) {
      dailyMap[String(d).padStart(2, "0")] = 0;
    }
    for (const tx of currentMonthTx) {
      if (tx.type !== "expense") continue;
      const dayKey = new Date(tx.date).toISOString().slice(8, 10);
      if (dailyMap[dayKey] !== undefined) dailyMap[dayKey] += Number(tx.amount || 0);
    }
    const dailySpending = Object.entries(dailyMap).map(([day, amount]) => ({ day, amount }));

    // Smart insights
    const netSavings = monthIncome - monthExpense;
    const savingsRate = monthIncome > 0 ? Math.round((netSavings / monthIncome) * 100) : 0;
    const momChange =
      prevMonthExpense > 0
        ? Math.round(((monthExpense - prevMonthExpense) / prevMonthExpense) * 100)
        : null;

    const nowDay = new Date().getUTCDate();
    const avgDailySpend = nowDay > 0 ? Math.round(monthExpense / nowDay) : 0;
    const projectedMonthSpend = avgDailySpend * daysInMonth;

    const smartInsights = [];
    if (expenseByCategory[0]) {
      smartInsights.push({
        title: "Top Spending Category",
        detail: `${expenseByCategory[0].category} accounts for ${expenseByCategory[0].percent}% of your ${selectedMonth} expenses.`,
        tone: "info",
      });
    }
    if (momChange !== null) {
      smartInsights.push({
        title: "Month-over-Month Trend",
        detail:
          momChange > 0
            ? `Spending is up ${momChange}% compared to last month.`
            : `Great job! Spending is down ${Math.abs(momChange)}% compared to last month.`,
        tone: momChange > 15 ? "warning" : "success",
      });
    }
    if (monthIncome > 0) {
      smartInsights.push({
        title: "Savings Rate",
        detail:
          savingsRate >= 20
            ? `Strong ${savingsRate}% savings rate this month — above the 20% benchmark.`
            : `Your savings rate is ${savingsRate}%. Aiming for 20%+ accelerates your goals.`,
        tone: savingsRate >= 20 ? "success" : "warning",
      });
    }
    if (budgetLimit > 0 && projectedMonthSpend > budgetLimit) {
      smartInsights.push({
        title: "Projected Overspend",
        detail: `At your current daily pace, projected month-end spend may exceed your budget.`,
        tone: "danger",
      });
    }

    const totalGoalTarget = goals.reduce((s, g) => s + Number(g.targetAmount || 0), 0);
    const totalGoalSaved = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);

    res.json({
      selectedMonth,
      kpis: {
        monthIncome,
        monthExpense,
        netSavings,
        savingsRate,
        allTimeIncome,
        allTimeExpense,
        netWorthBalance: allTimeIncome - allTimeExpense,
        budgetLimit,
        budgetRemaining: budgetLimit - monthExpense,
        budgetUsedPercent,
        transactionCount: currentMonthTx.length,
        avgDailySpend,
        projectedMonthSpend,
        momChange,
        totalGoalTarget,
        totalGoalSaved,
      },
      monthlyTrend,
      expenseByCategory,
      incomeByCategory,
      paymentMethods,
      dailySpending,
      recentTransactions: allTx.slice(0, 6).map((t) => t.toClientJSON()),
      topExpenses: currentMonthTx
        .filter((t) => t.type === "expense")
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5)
        .map((t) => t.toClientJSON()),
      smartInsights,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
