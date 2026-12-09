import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { createNotification } from "../utils/notifications.js";

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, currency } = req.body;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim() || cleanEmail.split("@")[0] || "User";
    const cleanPassword = String(password || "");

    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (cleanPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      currency: ["INR", "USD", "EUR", "GBP"].includes(currency) ? currency : "INR",
    });

    await createNotification({
      userId: user._id,
      type: "system",
      severity: "success",
      title: "Welcome to FinTrack!",
      message: "Set your monthly budget, track income & expenses, and create savings goals to unlock insights.",
      link: "/dashboard",
      dedupeKey: `welcome:${user._id.toString()}`,
    });

    const token = signToken(user._id.toString());
    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken(user._id.toString());
    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const { name, currency, monthlyBudget, preferences, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId).select("+passwordHash");
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    if (typeof name === "string" && name.trim().length >= 2) {
      user.name = name.trim();
    }
    if (["INR", "USD", "EUR", "GBP"].includes(currency)) {
      user.currency = currency;
    }
    if (monthlyBudget !== undefined && Number.isFinite(Number(monthlyBudget)) && Number(monthlyBudget) >= 0) {
      user.monthlyBudget = Number(monthlyBudget);
    }
    if (preferences && typeof preferences === "object") {
      if (typeof preferences.darkMode === "boolean") {
        user.preferences.darkMode = preferences.darkMode;
      }
      if (
        preferences.budgetAlertThreshold !== undefined &&
        Number(preferences.budgetAlertThreshold) >= 10 &&
        Number(preferences.budgetAlertThreshold) <= 100
      ) {
        user.preferences.budgetAlertThreshold = Number(preferences.budgetAlertThreshold);
      }
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required to set a new password." });
      }
      const valid = await bcrypt.compare(String(currentPassword), user.passwordHash);
      if (!valid) {
        return res.status(400).json({ error: "Current password is incorrect." });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters." });
      }
      user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    }

    await user.save();
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
