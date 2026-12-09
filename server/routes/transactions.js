import express from "express";
import Transaction, {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "../models/Transaction.js";
import { requireAuth } from "../middleware/auth.js";
import { evaluateExpenseNotifications } from "../utils/notifications.js";

const router = express.Router();

router.use(requireAuth);

router.get("/meta", (_req, res) => {
  res.json({
    expenseCategories: EXPENSE_CATEGORIES,
    incomeCategories: INCOME_CATEGORIES,
    paymentMethods: PAYMENT_METHODS,
  });
});

router.get("/", async (req, res, next) => {
  try {
    const {
      type,
      category,
      paymentMethod,
      startDate,
      endDate,
      search,
      sort = "-date",
      page = 1,
      limit = 100,
    } = req.query;

    const filter = { userId: req.userId };

    if (type && ["income", "expense"].includes(type)) {
      filter.type = type;
    }
    if (category && category !== "All") {
      filter.category = category;
    }
    if (paymentMethod && paymentMethod !== "All") {
      filter.paymentMethod = paymentMethod;
    }
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(`${startDate}T00:00:00.000Z`);
      if (endDate) filter.date.$lte = new Date(`${endDate}T23:59:59.999Z`);
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { category: regex }, { notes: regex }];
    }

    const allowedSorts = {
      "-date": { date: -1, createdAt: -1 },
      date: { date: 1, createdAt: 1 },
      "-amount": { amount: -1 },
      amount: { amount: 1 },
    };
    const sortObj = allowedSorts[sort] || allowedSorts["-date"];

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));

    const [items, totalCount, allMatching] = await Promise.all([
      Transaction.find(filter)
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Transaction.countDocuments(filter),
      Transaction.find(filter).select("type amount"),
    ]);

    const summary = allMatching.reduce(
      (acc, t) => {
        if (t.type === "income") acc.totalIncome += Number(t.amount || 0);
        else acc.totalExpense += Number(t.amount || 0);
        return acc;
      },
      { totalIncome: 0, totalExpense: 0 }
    );

    res.json({
      transactions: items.map((t) => t.toClientJSON()),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        pages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
      summary: {
        totalIncome: summary.totalIncome,
        totalExpense: summary.totalExpense,
        netBalance: summary.totalIncome - summary.totalExpense,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = Array.isArray(req.body) ? req.body : [req.body];
    if (payload.length === 0) {
      return res.status(400).json({ error: "No transaction data provided." });
    }

    const created = [];
    for (const item of payload) {
      const title = String(item.title ?? item.desc ?? "").trim();
      const amount = Number(item.amount);
      const type = item.type === "income" ? "income" : "expense";
      const category = String(item.category || (type === "income" ? "Salary" : "Other")).trim();
      const date = item.date ? new Date(item.date) : new Date();
      const paymentMethod = PAYMENT_METHODS.includes(item.paymentMethod) ? item.paymentMethod : "UPI";
      const notes = String(item.notes || "").trim();
      const isRecurring = Boolean(item.isRecurring);
      const recurringFrequency = ["weekly", "monthly", "yearly"].includes(item.recurringFrequency)
        ? item.recurringFrequency
        : "none";

      if (!title || !Number.isFinite(amount) || amount <= 0 || Number.isNaN(date.getTime())) {
        return res.status(400).json({
          error: "Each transaction requires a valid description, positive amount, and date.",
        });
      }

      const tx = await Transaction.create({
        userId: req.userId,
        type,
        title,
        category,
        amount,
        date,
        paymentMethod,
        notes,
        isRecurring,
        recurringFrequency: isRecurring ? recurringFrequency : "none",
      });

      created.push(tx);
      await evaluateExpenseNotifications(req.userId, tx);
    }

    res.status(201).json({
      transaction: created[0].toClientJSON(),
      transactions: created.map((t) => t.toClientJSON()),
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, userId: req.userId });
    if (!tx) {
      return res.status(404).json({ error: "Transaction not found." });
    }

    const { type, title, desc, category, amount, date, paymentMethod, notes, isRecurring, recurringFrequency } =
      req.body;

    if (type && ["income", "expense"].includes(type)) tx.type = type;
    if (title !== undefined || desc !== undefined) {
      const cleanTitle = String(title ?? desc ?? "").trim();
      if (!cleanTitle) return res.status(400).json({ error: "Description cannot be empty." });
      tx.title = cleanTitle;
    }
    if (category) tx.category = String(category).trim();
    if (amount !== undefined) {
      const num = Number(amount);
      if (!Number.isFinite(num) || num <= 0) {
        return res.status(400).json({ error: "Amount must be greater than zero." });
      }
      tx.amount = num;
    }
    if (date) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: "Invalid date." });
      }
      tx.date = parsed;
    }
    if (paymentMethod && PAYMENT_METHODS.includes(paymentMethod)) {
      tx.paymentMethod = paymentMethod;
    }
    if (notes !== undefined) tx.notes = String(notes).trim();
    if (typeof isRecurring === "boolean") tx.isRecurring = isRecurring;
    if (recurringFrequency && ["none", "weekly", "monthly", "yearly"].includes(recurringFrequency)) {
      tx.recurringFrequency = recurringFrequency;
    }

    await tx.save();
    await evaluateExpenseNotifications(req.userId, tx);

    res.json({ transaction: tx.toClientJSON() });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ error: "Transaction not found." });
    }
    res.json({ message: "Transaction deleted.", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
