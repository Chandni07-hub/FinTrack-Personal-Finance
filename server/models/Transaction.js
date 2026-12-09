import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Education",
  "Rent",
  "Subscriptions",
  "Other",
];

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Investments",
  "Gift",
  "Refund",
  "Other",
];

export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Bank Transfer", "Wallet", "Other"];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
      default: "expense",
    },
    title: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      default: "Other",
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "UPI",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringFrequency: {
      type: String,
      enum: ["none", "weekly", "monthly", "yearly"],
      default: "none",
    },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, category: 1 });

transactionSchema.methods.toClientJSON = function () {
  return {
    id: this._id.toString(),
    userId: this.userId.toString(),
    type: this.type,
    title: this.title,
    desc: this.title,
    category: this.category,
    amount: this.amount,
    date: this.date instanceof Date ? this.date.toISOString().slice(0, 10) : String(this.date).slice(0, 10),
    paymentMethod: this.paymentMethod,
    notes: this.notes,
    isRecurring: this.isRecurring,
    recurringFrequency: this.recurringFrequency,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("Transaction", transactionSchema);
