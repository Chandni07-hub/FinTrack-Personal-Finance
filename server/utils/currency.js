const CURRENCY_SYMBOLS = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

const PDF_CURRENCY_PREFIX = {
  INR: "INR ",
  USD: "$",
  EUR: "EUR ",
  GBP: "GBP ",
};

export function formatMoney(amount, currency = "INR", { pdfSafe = false } = {}) {
  const value = Number(amount || 0);
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const prefix = pdfSafe
    ? PDF_CURRENCY_PREFIX[currency] || "INR "
    : CURRENCY_SYMBOLS[currency] || "₹";
  return `${prefix}${value.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
