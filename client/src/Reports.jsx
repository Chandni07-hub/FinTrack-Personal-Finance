import React, { useCallback, useEffect, useState } from "react";
import { FileText, FileSpreadsheet, Download, RotateCcw } from "lucide-react";
import AppLayout from "./components/AppLayout";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { apiFetch, downloadReportFile } from "./services/api";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, formatCurrency } from "./utils/format";

export default function Reports() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || "INR";

  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [dataset, setDataset] = useState({
    transactions: [],
    summary: { recordCount: 0, totalIncome: 0, totalExpense: 0, netFlow: 0, avgTransaction: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (categoryFilter !== "All") params.set("category", categoryFilter);
    if (dateFrom) params.set("startDate", dateFrom);
    if (dateTo) params.set("endDate", dateTo);
    return params.toString();
  }, [typeFilter, categoryFilter, dateFrom, dateTo]);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const qs = buildQueryString();
      const data = await apiFetch(`/reports/summary${qs ? `?${qs}` : ""}`);
      setDataset(data);
    } catch (err) {
      showToast(err.message || "Failed to load report summary", "error");
    } finally {
      setLoading(false);
    }
  }, [buildQueryString, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (format) => {
    try {
      setExporting(format);
      const qs = buildQueryString();
      const ext = format === "excel" ? "xlsx" : format;
      await downloadReportFile(
        `/reports/export/${format}${qs ? `?${qs}` : ""}`,
        `FinTrack_Report_${new Date().toISOString().slice(0, 10)}.${ext}`
      );
      showToast(`${format.toUpperCase()} report downloaded!`, "success");
    } catch (err) {
      showToast(err.message || `Failed to export ${format}`, "error");
    } finally {
      setExporting("");
    }
  };

  const allCategories = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));
  const { transactions, summary } = dataset;

  return (
    <AppLayout
      title="Financial Reports"
      subtitle="Generate filtered PDF, multi-sheet Excel, and CSV financial statements"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExport("pdf")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <FileText className="w-4 h-4" />
            {exporting === "pdf" ? "Exporting..." : "PDF"}
          </button>
          <button
            onClick={() => handleExport("excel")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exporting === "excel" ? "Exporting..." : "Excel"}
          </button>
          <button
            onClick={() => handleExport("csv")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {exporting === "csv" ? "Exporting..." : "CSV"}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm">Report Filters</h2>
            <button
              onClick={() => {
                setTypeFilter("all");
                setCategoryFilter("All");
                setDateFrom("");
                setDateTo("");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="all">All Types (Income & Expense)</option>
              <option value="expense">Expenses Only</option>
              <option value="income">Income Only</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="All">All Categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Matching Records</p>
            <p className="text-2xl font-bold mt-1">{summary.recordCount}</p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Income</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(summary.totalIncome, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Expenses</p>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
              {formatCurrency(summary.totalExpense, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Net Cash Flow</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {formatCurrency(summary.netFlow, currency)}
            </p>
          </div>
        </div>

        {/* Preview Table */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-base">Report Preview</h3>
            <span className="text-xs text-slate-500">
              Excel export includes Summary, Transactions, Budgets, and Savings Goals sheets
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Loading report data...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      No transactions match your report filters.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{t.date}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            t.type === "income"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600"
                              : "bg-rose-50 dark:bg-rose-950/60 text-rose-600"
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">{t.title}</td>
                      <td className="px-4 py-3">{t.category}</td>
                      <td className="px-4 py-3 text-slate-500">{t.paymentMethod}</td>
                      <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                        {formatCurrency(t.amount, currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
