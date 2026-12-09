import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    note: { type: String, trim: true, default: "" },
    date: { type: Date, default: Date.now },
  },
  { _id: true }
);

const goalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Goal title is required"],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      trim: true,
      default: "Emergency Fund",
    },
    targetAmount: {
      type: Number,
      required: [true, "Target amount is required"],
      min: [1, "Target amount must be at least 1"],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    contributions: [contributionSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Goal", goalSchema);
