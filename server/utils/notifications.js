import Budget from "../models/Budget.js";
import Notification from "../models/Notification.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { formatMoney } from "./currency.js";

/**
 * Create a deduplicated notification for a user if dedupeKey is provided.
 */
export async function createNotification({
  userId,
  type,
  title,
  message,
  severity = "info",
  link = "/dashboard",
  dedupeKey = null,
}) {
  if (dedupeKey) {
    const existing = await Notification.findOne({ userId, dedupeKey });
    if (existing) {
      existing.title = title;
      existing.message = message;
      existing.severity = severity;
      existing.isRead = false;
      await existing.save();
      return existing;
    }
  }

  return Notification.create({
    userId,
    type,
    title,
    message,
    severity,
    link,
    dedupeKey,
  });
}

/**
 * Evaluate overall and category budgets for the month of a transaction,
 * plus large-expense notifications.
 */
export async function evaluateExpenseNotifications(userId, transaction) {
  if (!transaction || transaction.type !== "expense") return;

  const user = await User.findById(userId);
  const currency = user?.currency || "INR";
  const dateObj = new Date(transaction.date);
  const monthStr = dateObj.toISOString().slice(0, 7);
  const start = new Date(`${monthStr}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  const monthExpenses = await Transaction.find({
    userId,
    type: "expense",
    date: { $gte: start, $lt: end },
  });

  const totalMonthSpent = monthExpenses.reduce((s, t) => s + Number(t.amount || 0), 0);
  const catMonthSpent = monthExpenses
    .filter((t) => t.category === transaction.category)
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const budgets = await Budget.find({ userId, month: monthStr });
  const overallBudget = budgets.find((b) => b.category === "Overall");
  const effectiveOverallLimit =
    overallBudget?.limit > 0 ? overallBudget.limit : Number(user?.monthlyBudget || 0);
  const overallThreshold =
    overallBudget?.alertThreshold || user?.preferences?.budgetAlertThreshold || 80;

  if (effectiveOverallLimit > 0) {
    const pct = Math.round((totalMonthSpent / effectiveOverallLimit) * 100);
    if (pct >= 100) {
      await createNotification({
        userId,
        type: "budget_exceeded",
        severity: "danger",
        title: `Monthly Budget Exceeded (${monthStr})`,
        message: `You have spent ${formatMoney(totalMonthSpent, currency)} out of your ${formatMoney(effectiveOverallLimit, currency)} monthly budget (${pct}%).`,
        link: "/budgets",
        dedupeKey: `budget_exceeded:Overall:${monthStr}`,
      });
    } else if (pct >= overallThreshold) {
      await createNotification({
        userId,
        type: "budget_warning",
        severity: "warning",
        title: `Monthly Budget Alert (${pct}%)`,
        message: `You have used ${pct}% of your ${monthStr} overall budget (${formatMoney(totalMonthSpent, currency)} / ${formatMoney(effectiveOverallLimit, currency)}).`,
        link: "/budgets",
        dedupeKey: `budget_warning:Overall:${monthStr}`,
      });
    }
  }

  const catBudget = budgets.find((b) => b.category === transaction.category);
  if (catBudget && catBudget.limit > 0) {
    const pct = Math.round((catMonthSpent / catBudget.limit) * 100);
    if (pct >= 100) {
      await createNotification({
        userId,
        type: "budget_exceeded",
        severity: "danger",
        title: `${transaction.category} Budget Exceeded`,
        message: `${transaction.category} spending reached ${formatMoney(catMonthSpent, currency)} against a ${formatMoney(catBudget.limit, currency)} limit (${pct}%).`,
        link: "/budgets",
        dedupeKey: `budget_exceeded:${transaction.category}:${monthStr}`,
      });
    } else if (pct >= catBudget.alertThreshold) {
      await createNotification({
        userId,
        type: "budget_warning",
        severity: "warning",
        title: `${transaction.category} Budget at ${pct}%`,
        message: `You have spent ${formatMoney(catMonthSpent, currency)} of ${formatMoney(catBudget.limit, currency)} budgeted for ${transaction.category}.`,
        link: "/budgets",
        dedupeKey: `budget_warning:${transaction.category}:${monthStr}`,
      });
    }
  }

  // Large expense alert
  const largeThreshold = effectiveOverallLimit > 0 ? Math.max(5000, effectiveOverallLimit * 0.35) : 10000;
  if (Number(transaction.amount) >= largeThreshold) {
    await createNotification({
      userId,
      type: "large_expense",
      severity: "info",
      title: `Large Expense Recorded`,
      message: `${transaction.title} (${transaction.category}) of ${formatMoney(transaction.amount, currency)} was added on ${dateObj.toISOString().slice(0, 10)}.`,
      link: "/transactions",
      dedupeKey: `large_expense:${transaction._id.toString()}`,
    });
  }
}

export async function evaluateGoalNotifications(userId, goal) {
  const user = await User.findById(userId);
  const currency = user?.currency || "INR";
  const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);

  if (pct >= 100) {
    await createNotification({
      userId,
      type: "goal_completed",
      severity: "success",
      title: `Savings Goal Achieved: ${goal.title}!`,
      message: `Congratulations! You reached ${formatMoney(goal.currentAmount, currency)} toward your ${formatMoney(goal.targetAmount, currency)} goal.`,
      link: "/goals",
      dedupeKey: `goal_completed:${goal._id.toString()}`,
    });
  } else if (pct >= 75) {
    await createNotification({
      userId,
      type: "goal_milestone",
      severity: "success",
      title: `75% Milestone Reached: ${goal.title}`,
      message: `You are ${pct}% of the way to your ${goal.title} goal (${formatMoney(goal.currentAmount, currency)} / ${formatMoney(goal.targetAmount, currency)}).`,
      link: "/goals",
      dedupeKey: `goal_milestone_75:${goal._id.toString()}`,
    });
  } else if (pct >= 50) {
    await createNotification({
      userId,
      type: "goal_milestone",
      severity: "info",
      title: `Halfway There: ${goal.title}`,
      message: `You have saved ${pct}% of your ${goal.title} target (${formatMoney(goal.currentAmount, currency)} / ${formatMoney(goal.targetAmount, currency)}).`,
      link: "/goals",
      dedupeKey: `goal_milestone_50:${goal._id.toString()}`,
    });
  }
}
