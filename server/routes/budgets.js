import express from "express";
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

function currentMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

router.get("/", async (req, res, next) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month) ? req.query.month : currentMonthStr();
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const [budgets, monthExpenses, user] = await Promise.all([
      Budget.find({ userId: req.userId, month }).sort({ category: 1 }),
      Transaction.find({ userId: req.userId, type: "expense", date: { $gte: start, $lt: end } }),
      User.findById(req.userId),
    ]);

    const spentByCategory = {};
    let totalSpent = 0;
    for (const tx of monthExpenses) {
      const amt = Number(tx.amount || 0);
      totalSpent += amt;
      spentByCategory[tx.category] = (spentByCategory[tx.category] || 0) + amt;
    }

    const enriched = budgets.map((b) => {
      const spent = b.category === "Overall" ? totalSpent : spentByCategory[b.category] || 0;
      const limit = Number(b.limit || 0);
      const remaining = limit - spent;
      const percentUsed = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const status =
        limit <= 0 ? "unset" : percentUsed >= 100 ? "exceeded" : percentUsed >= b.alertThreshold ? "warning" : "healthy";

      return {
        id: b._id.toString(),
        category: b.category,
        limit,
        month: b.month,
        alertThreshold: b.alertThreshold,
        spent,
        remaining,
        percentUsed,
        status,
      };
    });

    // Ensure Overall summary exists in response even if user only set user.monthlyBudget
    let overall = enriched.find((b) => b.category === "Overall");
    if (!overall) {
      const fallbackLimit = Number(user?.monthlyBudget || 0);
      const threshold = user?.preferences?.budgetAlertThreshold || 80;
      const percentUsed = fallbackLimit > 0 ? Math.round((totalSpent / fallbackLimit) * 100) : 0;
      overall = {
        id: null,
        category: "Overall",
        limit: fallbackLimit,
        month,
        alertThreshold: threshold,
        spent: totalSpent,
        remaining: fallbackLimit - totalSpent,
        percentUsed,
        status:
          fallbackLimit <= 0
            ? "unset"
            : percentUsed >= 100
            ? "exceeded"
            : percentUsed >= threshold
            ? "warning"
            : "healthy",
      };
    }

    res.json({
      month,
      overall,
      budgets: enriched,
      spentByCategory,
      totalSpent,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const category = String(req.body.category || "Overall").trim();
    const month = /^\d{4}-\d{2}$/.test(req.body.month) ? req.body.month : currentMonthStr();
    const limit = Number(req.body.limit);
    const alertThreshold = Math.min(100, Math.max(10, Number(req.body.alertThreshold || 80)));

    if (!Number.isFinite(limit) || limit < 0) {
      return res.status(400).json({ error: "Budget limit must be a non-negative number." });
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.userId, category, month },
      { $set: { limit, alertThreshold } },
      { new: true, upsert: true, runValidators: true }
    );

    if (category === "Overall") {
      await User.findByIdAndUpdate(req.userId, { monthlyBudget: limit });
    }

    res.status(201).json({
      budget: {
        id: budget._id.toString(),
        category: budget.category,
        limit: budget.limit,
        month: budget.month,
        alertThreshold: budget.alertThreshold,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: "Budget not found." });
    }
    res.json({ message: "Budget deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
