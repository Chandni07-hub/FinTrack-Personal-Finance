import express from "express";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import Budget from "../models/Budget.js";
import Goal from "../models/Goal.js";
import Transaction from "../models/Transaction.js";
import { requireAuth } from "../middleware/auth.js";
import { formatMoney } from "../utils/currency.js";

const router = express.Router();
router.use(requireAuth);

function buildTransactionFilter(userId, query) {
  const filter = { userId };
  if (query.type && ["income", "expense"].includes(query.type)) {
    filter.type = query.type;
  }
  if (query.category && query.category !== "All") {
    filter.category = query.category;
  }
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(`${query.startDate}T00:00:00.000Z`);
    if (query.endDate) filter.date.$lte = new Date(`${query.endDate}T23:59:59.999Z`);
  }
  return filter;
}

async function getReportDataset(userId, query) {
  const filter = buildTransactionFilter(userId, query);
  const transactions = await Transaction.find(filter).sort({ date: -1 });
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const categoryMap = {};
  for (const t of transactions) {
    const key = `${t.type}:${t.category}`;
    if (!categoryMap[key]) {
      categoryMap[key] = { type: t.type, category: t.category, total: 0, count: 0 };
    }
    categoryMap[key].total += Number(t.amount || 0);
    categoryMap[key].count += 1;
  }

  return {
    transactions: transactions.map((t) => t.toClientJSON()),
    summary: {
      recordCount: transactions.length,
      totalIncome,
      totalExpense,
      netFlow: totalIncome - totalExpense,
      avgTransaction: transactions.length
        ? Math.round((totalIncome + totalExpense) / transactions.length)
        : 0,
    },
    categoryBreakdown: Object.values(categoryMap).sort((a, b) => b.total - a.total),
  };
}

router.get("/summary", async (req, res, next) => {
  try {
    const dataset = await getReportDataset(req.userId, req.query);
    res.json(dataset);
  } catch (err) {
    next(err);
  }
});

router.get("/export/csv", async (req, res, next) => {
  try {
    const { transactions } = await getReportDataset(req.userId, req.query);
    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Date", "Type", "Description", "Category", "Payment Method", "Amount", "Notes"];
    const lines = [
      header.join(","),
      ...transactions.map((t) =>
        [t.date, t.type, t.title, t.category, t.paymentMethod, t.amount, t.notes].map(escape).join(",")
      ),
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="financial_report.csv"');
    res.send(lines.join("\n"));
  } catch (err) {
    next(err);
  }
});

router.get("/export/excel", async (req, res, next) => {
  try {
    const currency = req.user?.currency || "INR";
    const { transactions, summary, categoryBreakdown } = await getReportDataset(req.userId, req.query);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const [budgets, goals] = await Promise.all([
      Budget.find({ userId: req.userId, month: currentMonth }),
      Goal.find({ userId: req.userId }),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "FinTrack Personal Finance";
    workbook.created = new Date();

    // Sheet 1: Summary
    const summarySheet = workbook.addWorksheet("Summary");
    summarySheet.columns = [
      { header: "Metric", key: "metric", width: 28 },
      { header: "Value", key: "value", width: 24 },
    ];
    summarySheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    summarySheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } };

    summarySheet.addRows([
      { metric: "Account Holder", value: req.user.name },
      { metric: "Email", value: req.user.email },
      { metric: "Currency", value: currency },
      { metric: "Generated On", value: new Date().toISOString().slice(0, 10) },
      { metric: "Total Transactions", value: summary.recordCount },
      { metric: "Total Income", value: formatMoney(summary.totalIncome, currency) },
      { metric: "Total Expenses", value: formatMoney(summary.totalExpense, currency) },
      { metric: "Net Cash Flow", value: formatMoney(summary.netFlow, currency) },
    ]);

    summarySheet.addRow({});
    const catHeader = summarySheet.addRow(["Type", "Category", "Count", "Total"]);
    catHeader.font = { bold: true };
    for (const c of categoryBreakdown) {
      summarySheet.addRow([c.type, c.category, c.count, c.total]);
    }

    // Sheet 2: Transactions
    const txSheet = workbook.addWorksheet("Transactions");
    txSheet.columns = [
      { header: "Date", key: "date", width: 14 },
      { header: "Type", key: "type", width: 12 },
      { header: "Description", key: "title", width: 30 },
      { header: "Category", key: "category", width: 18 },
      { header: "Payment Method", key: "paymentMethod", width: 16 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Notes", key: "notes", width: 30 },
    ];
    txSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    txSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
    transactions.forEach((t) => txSheet.addRow(t));

    // Sheet 3: Budgets
    const budgetSheet = workbook.addWorksheet("Budgets");
    budgetSheet.columns = [
      { header: "Month", key: "month", width: 14 },
      { header: "Category", key: "category", width: 20 },
      { header: "Limit", key: "limit", width: 16 },
      { header: "Alert Threshold (%)", key: "alertThreshold", width: 20 },
    ];
    budgetSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    budgetSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0D9488" } };
    budgets.forEach((b) =>
      budgetSheet.addRow({
        month: b.month,
        category: b.category,
        limit: b.limit,
        alertThreshold: b.alertThreshold,
      })
    );

    // Sheet 4: Savings Goals
    const goalSheet = workbook.addWorksheet("Savings Goals");
    goalSheet.columns = [
      { header: "Title", key: "title", width: 26 },
      { header: "Category", key: "category", width: 18 },
      { header: "Current Saved", key: "currentAmount", width: 16 },
      { header: "Target Amount", key: "targetAmount", width: 16 },
      { header: "Status", key: "status", width: 14 },
      { header: "Target Date", key: "targetDate", width: 14 },
    ];
    goalSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    goalSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7C3AED" } };
    goals.forEach((g) =>
      goalSheet.addRow({
        title: g.title,
        category: g.category,
        currentAmount: g.currentAmount,
        targetAmount: g.targetAmount,
        status: g.status,
        targetDate: g.targetDate ? new Date(g.targetDate).toISOString().slice(0, 10) : "-",
      })
    );

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", 'attachment; filename="financial_report.xlsx"');
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

router.get("/export/pdf", async (req, res, next) => {
  try {
    const currency = req.user?.currency || "INR";
    const { transactions, summary, categoryBreakdown } = await getReportDataset(req.userId, req.query);

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="financial_report.pdf"');
    doc.pipe(res);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 92).fill("#1E1B4B");
    doc.fillColor("#FFFFFF").fontSize(22).font("Helvetica-Bold").text("FinTrack Financial Report", 40, 26);
    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#C7D2FE")
      .text(
        `Prepared for ${req.user.name} (${req.user.email})  |  Generated: ${new Date().toISOString().slice(0, 10)}`,
        40,
        56
      );

    doc.moveDown(3);
    doc.fillColor("#0F172A");

    // Summary Cards
    const startY = 112;
    const cardW = 122;
    const gap = 10;
    const cards = [
      { label: "Total Records", val: String(summary.recordCount), color: "#4F46E5" },
      { label: "Total Income", val: formatMoney(summary.totalIncome, currency, { pdfSafe: true }), color: "#059669" },
      { label: "Total Expenses", val: formatMoney(summary.totalExpense, currency, { pdfSafe: true }), color: "#E11D48" },
      { label: "Net Cash Flow", val: formatMoney(summary.netFlow, currency, { pdfSafe: true }), color: "#0284C7" },
    ];

    cards.forEach((c, idx) => {
      const x = 40 + idx * (cardW + gap);
      doc.roundedRect(x, startY, cardW, 54, 6).fill("#F8FAFC").stroke("#E2E8F0");
      doc.fillColor("#64748B").fontSize(8.5).font("Helvetica").text(c.label, x + 10, startY + 10, { width: cardW - 20 });
      doc.fillColor(c.color).fontSize(12).font("Helvetica-Bold").text(c.val, x + 10, startY + 26, { width: cardW - 20 });
    });

    // Category Breakdown
    let y = startY + 78;
    doc.fillColor("#0F172A").fontSize(13).font("Helvetica-Bold").text("Category Breakdown", 40, y);
    y += 20;

    if (categoryBreakdown.length === 0) {
      doc.fontSize(10).font("Helvetica").fillColor("#64748B").text("No transactions match the selected filters.", 40, y);
      y += 20;
    } else {
      for (const c of categoryBreakdown.slice(0, 10)) {
        if (y > 740) {
          doc.addPage();
          y = 40;
        }
        doc
          .fontSize(9.5)
          .font("Helvetica")
          .fillColor("#334155")
          .text(`${c.type.toUpperCase()} - ${c.category} (${c.count} tx)`, 40, y)
          .text(formatMoney(c.total, currency, { pdfSafe: true }), 420, y, { width: 135, align: "right" });
        y += 16;
      }
    }

    // Transactions Table
    y += 16;
    if (y > 700) {
      doc.addPage();
      y = 40;
    }
    doc.fillColor("#0F172A").fontSize(13).font("Helvetica-Bold").text("Transactions", 40, y);
    y += 20;

    const drawTableHeader = (top) => {
      doc.rect(40, top, 515, 22).fill("#EEF2FF");
      doc.fillColor("#312E81").fontSize(9).font("Helvetica-Bold");
      doc.text("Date", 46, top + 6, { width: 70 });
      doc.text("Type", 118, top + 6, { width: 55 });
      doc.text("Description", 175, top + 6, { width: 165 });
      doc.text("Category", 345, top + 6, { width: 95 });
      doc.text("Amount", 445, top + 6, { width: 102, align: "right" });
      return top + 24;
    };

    y = drawTableHeader(y);

    if (transactions.length === 0) {
      doc.fontSize(10).font("Helvetica").fillColor("#64748B").text("No transactions found.", 46, y + 6);
    } else {
      for (const t of transactions) {
        if (y > 760) {
          doc.addPage();
          y = drawTableHeader(40);
        }
        doc.fontSize(8.5).font("Helvetica").fillColor("#1E293B");
        doc.text(t.date, 46, y + 4, { width: 70 });
        doc
          .fillColor(t.type === "income" ? "#059669" : "#E11D48")
          .text(t.type.toUpperCase(), 118, y + 4, { width: 55 });
        doc.fillColor("#1E293B").text(t.title, 175, y + 4, { width: 165, ellipsis: true });
        doc.fillColor("#475569").text(t.category, 345, y + 4, { width: 95, ellipsis: true });
        doc
          .fillColor(t.type === "income" ? "#059669" : "#0F172A")
          .text(formatMoney(t.amount, currency, { pdfSafe: true }), 445, y + 4, {
            width: 102,
            align: "right",
          });
        doc.moveTo(40, y + 19).lineTo(555, y + 19).strokeColor("#F1F5F9").stroke();
        y += 20;
      }
    }

    doc.end();
  } catch (err) {
    next(err);
  }
});

export default router;
