import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR",
    },
    monthlyBudget: {
      type: Number,
      default: 0,
      min: 0,
    },
    preferences: {
      darkMode: { type: Boolean, default: false },
      budgetAlertThreshold: { type: Number, default: 80, min: 10, max: 100 },
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    currency: this.currency,
    monthlyBudget: this.monthlyBudget,
    preferences: this.preferences,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("User", userSchema);
