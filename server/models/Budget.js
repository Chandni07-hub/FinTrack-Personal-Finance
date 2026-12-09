import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      default: "Overall",
    },
    limit: {
      type: Number,
      required: true,
      min: [0, "Budget limit cannot be negative"],
    },
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"],
    },
    alertThreshold: {
      type: Number,
      default: 80,
      min: 10,
      max: 100,
    },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, category: 1, month: 1 }, { unique: true });

export default mongoose.model("Budget", budgetSchema);
