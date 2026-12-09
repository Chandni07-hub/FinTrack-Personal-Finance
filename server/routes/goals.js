import express from "express";
import Goal from "../models/Goal.js";
import { requireAuth } from "../middleware/auth.js";
import { evaluateGoalNotifications } from "../utils/notifications.js";

const router = express.Router();
router.use(requireAuth);

function formatGoal(g) {
  const target = Number(g.targetAmount || 0);
  const current = Number(g.currentAmount || 0);
  const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const remaining = Math.max(0, target - current);

  let daysLeft = null;
  let suggestedMonthly = null;
  if (g.targetDate) {
    const diffMs = new Date(g.targetDate).getTime() - Date.now();
    daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30));
    suggestedMonthly = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;
  }

  return {
    id: g._id.toString(),
    title: g.title,
    category: g.category,
    targetAmount: target,
    currentAmount: current,
    remaining,
    progress,
    targetDate: g.targetDate ? new Date(g.targetDate).toISOString().slice(0, 10) : "",
    daysLeft,
    suggestedMonthly,
    status: g.status,
    notes: g.notes,
    contributions: (g.contributions || []).slice(-10).reverse().map((c) => ({
      id: c._id.toString(),
      amount: c.amount,
      note: c.note,
      date: new Date(c.date).toISOString().slice(0, 10),
    })),
    createdAt: g.createdAt,
  };
}

router.get("/", async (req, res, next) => {
  try {
    const goals = await Goal.find({ userId: req.userId }).sort({ status: 1, createdAt: -1 });
    const formatted = goals.map(formatGoal);
    const totalTarget = formatted.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = formatted.reduce((s, g) => s + g.currentAmount, 0);

    res.json({
      goals: formatted,
      summary: {
        count: formatted.length,
        completedCount: formatted.filter((g) => g.status === "completed").length,
        totalTarget,
        totalSaved,
        overallProgress: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    const category = String(req.body.category || "Emergency Fund").trim();
    const targetAmount = Number(req.body.targetAmount);
    const currentAmount = Math.max(0, Number(req.body.currentAmount || 0));
    const targetDate = req.body.targetDate ? new Date(req.body.targetDate) : null;
    const notes = String(req.body.notes || "").trim();

    if (!title || !Number.isFinite(targetAmount) || targetAmount <= 0) {
      return res.status(400).json({ error: "Goal title and positive target amount are required." });
    }

    const status = currentAmount >= targetAmount ? "completed" : "active";
    const contributions =
      currentAmount > 0 ? [{ amount: currentAmount, note: "Initial deposit", date: new Date() }] : [];

    const goal = await Goal.create({
      userId: req.userId,
      title,
      category,
      targetAmount,
      currentAmount,
      targetDate: targetDate && !Number.isNaN(targetDate.getTime()) ? targetDate : null,
      status,
      notes,
      contributions,
    });

    await evaluateGoalNotifications(req.userId, goal);

    res.status(201).json({ goal: formatGoal(goal) });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ error: "Goal not found." });
    }

    if (req.body.title !== undefined) {
      const clean = String(req.body.title).trim();
      if (!clean) return res.status(400).json({ error: "Title cannot be empty." });
      goal.title = clean;
    }
    if (req.body.category !== undefined) goal.category = String(req.body.category).trim();
    if (req.body.targetAmount !== undefined) {
      const num = Number(req.body.targetAmount);
      if (!Number.isFinite(num) || num <= 0) {
        return res.status(400).json({ error: "Target amount must be positive." });
      }
      goal.targetAmount = num;
    }
    if (req.body.targetDate !== undefined) {
      goal.targetDate = req.body.targetDate ? new Date(req.body.targetDate) : null;
    }
    if (req.body.notes !== undefined) goal.notes = String(req.body.notes).trim();

    goal.status = goal.currentAmount >= goal.targetAmount ? "completed" : "active";
    await goal.save();
    await evaluateGoalNotifications(req.userId, goal);

    res.json({ goal: formatGoal(goal) });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/contribute", async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.userId });
    if (!goal) {
      return res.status(404).json({ error: "Goal not found." });
    }

    const amount = Number(req.body.amount);
    const note = String(req.body.note || "").trim();
    if (!Number.isFinite(amount) || amount === 0) {
      return res.status(400).json({ error: "Contribution amount must be non-zero." });
    }

    const nextAmount = goal.currentAmount + amount;
    if (nextAmount < 0) {
      return res.status(400).json({ error: "Cannot withdraw more than current saved amount." });
    }

    goal.currentAmount = nextAmount;
    goal.status = goal.currentAmount >= goal.targetAmount ? "completed" : "active";
    goal.contributions.push({
      amount,
      note: note || (amount > 0 ? "Contribution" : "Withdrawal"),
      date: new Date(),
    });

    await goal.save();
    if (amount > 0) {
      await evaluateGoalNotifications(req.userId, goal);
    }

    res.json({ goal: formatGoal(goal) });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Goal.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: "Goal not found." });
    }
    res.json({ message: "Goal deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
