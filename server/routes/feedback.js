import express from "express";
import Feedback from "../models/Feedback.js";
import { optionalAuth } from "../middleware/auth.js";

const router = express.Router();

router.post("/", optionalAuth, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const message = String(req.body.message ?? req.body.feedback ?? "").trim();
    const rating = Math.min(5, Math.max(1, Number(req.body.rating || 5)));

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Name, email, and feedback message are required." });
    }

    const saved = await Feedback.create({
      userId: req.userId || null,
      name,
      email,
      rating,
      message,
    });

    res.status(201).json({
      message: "Thank you for your feedback!",
      feedback: {
        id: saved._id.toString(),
        name: saved.name,
        rating: saved.rating,
        createdAt: saved.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
