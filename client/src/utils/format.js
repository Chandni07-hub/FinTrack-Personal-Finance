export const CURRENCY_CONFIG = {
  INR: { symbol: "₹", locale: "en-IN", label: "INR (₹)" },
  USD: { symbol: "$", locale: "en-US", label: "USD ($)" },
  EUR: { symbol: "€", locale: "de-DE", label: "EUR (€)" },
  GBP: { symbol: "£", locale: "en-GB", label: "GBP (£)" },
};

export function formatCurrency(amount, currency = "INR") {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const num = Number(amount || 0);
  const absFormatted = Math.abs(num).toLocaleString(cfg.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${num < 0 ? "-" : ""}${cfg.symbol}${absFormatted}`;
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function currentMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

export function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || "";
  const [y, m] = ym.split("-");
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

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

export const GOAL_CATEGORIES = [
  "Emergency Fund",
  "Travel",
  "Gadgets",
  "Home",
  "Education",
  "Investment",
  "Vehicle",
  "Other",
];

export const CATEGORY_COLORS = {
  Food: "#f97316",
  Travel: "#0ea5e9",
  Shopping: "#ec4899",
  Bills: "#eab308",
  Entertainment: "#8b5cf6",
  Health: "#10b981",
  Education: "#3b82f6",
  Rent: "#6366f1",
  Subscriptions: "#14b8a6",
  Salary: "#10b981",
  Freelance: "#6366f1",
  Business: "#0ea5e9",
  Investments: "#8b5cf6",
  Gift: "#ec4899",
  Refund: "#14b8a6",
  Other: "#64748b",
};
