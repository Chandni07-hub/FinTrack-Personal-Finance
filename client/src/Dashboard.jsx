import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  Sparkles,
  Target,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import AppLayout from "./components/AppLayout";
import ChartCanvas from "./components/ChartCanvas";
import TransactionModal from "./components/TransactionModal";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { apiFetch } from "./services/api";
import {
  CATEGORY_COLORS,
  currentMonthStr,
  formatCurrency,
  formatMonthLabel,
} from "./utils/format";

export default function Dashboard() {
  const { user, darkMode, refreshNotifications } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || "INR";

  const [month, setMonth] = useState(currentMonthStr());
  const [overview, setOverview] = useState(null);
  const [budgetsData, setBudgetsData] = useState(null);
  const [goalsData, setGoalsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Quick budget editor
  const [budgetInput, setBudgetInput] = useState("");
  const [savingBudget, setSavingBudget] = useState(false);

  // Add/Edit Transaction Modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [savingTx, setSavingTx] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [ov, bd, gl] = await Promise.all([
        apiFetch(`/analytics/overview?month=${month}&months=6`),
        apiFetch(`/budgets?month=${month}`),
        apiFetch("/goals"),
      ]);
      setOverview(ov);
      setBudgetsData(bd);
      setGoalsData(gl);
      await refreshNotifications();
    } catch (err) {
      showToast(err.message || "Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [month, refreshNotifications, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSetOverallBudget = async (e) => {
    e.preventDefault();
    const limit = Number(budgetInput);
    if (!Number.isFinite(limit) || limit <= 0) {
      showToast("Please enter a valid positive budget amount.", "warning");
      return;
    }
    try {
      setSavingBudget(true);
      await apiFetch("/budgets", {
        method: "POST",
        body: JSON.stringify({ category: "Overall", month, limit, alertThreshold: 80 }),
      });
      showToast(`Monthly budget set to ${formatCurrency(limit, currency)}`, "success");
      setBudgetInput("");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Failed to update budget", "error");
    } finally {
      setSavingBudget(false);
    }
  };

  const handleSaveTx = async (payload) => {
    try {
      setSavingTx(true);
      if (editingTx) {
        await apiFetch(`/transactions/${editingTx.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast("Transaction updated.", "success");
      } else {
        await apiFetch("/transactions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast(`${payload.type === "income" ? "Income" : "Expense"} added.`, "success");
      }
      setTxModalOpen(false);
      setEditingTx(null);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Failed to save transaction", "error");
    } finally {
      setSavingTx(false);
    }
  };

  const handleDeleteTx = async (id) => {
    try {
      await apiFetch(`/transactions/${id}`, { method: "DELETE" });
      showToast("Transaction deleted.", "info");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Failed to delete transaction", "error");
    }
  };

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      await apiFetch("/demo/seed", {
        method: "POST",
        body: JSON.stringify({ force: false }),
      });
      showToast("Sample financial data loaded!", "success");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Could not load sample data", "warning");
    } finally {
      setSeeding(false);
    }
  };

  const trendChartData = useMemo(() => {
    const trend = overview?.monthlyTrend || [];
    return {
      labels: trend.map((m) => formatMonthLabel(m.month)),
      datasets: [
        {
          label: "Income",
          data: trend.map((m) => m.income),
          backgroundColor: "rgba(16, 185, 129, 0.85)",
          borderRadius: 8,
        },
        {
          label: "Expenses",
          data: trend.map((m) => m.expense),
          backgroundColor: "rgba(244, 63, 94, 0.85)",
          borderRadius: 8,
        },
      ],
    };
  }, [overview]);

  const categoryChartData = useMemo(() => {
    const cats = overview?.expenseByCategory || [];
    return {
      labels: cats.map((c) => c.category),
      datasets: [
        {
          data: cats.map((c) => c.amount),
          backgroundColor: cats.map((c) => CATEGORY_COLORS[c.category] || "#6366f1"),
          borderWidth: 0,
        },
      ],
    };
  }, [overview]);

  const chartTextColor = darkMode ? "#cbd5e1" : "#475569";
  const gridColor = darkMode ? "rgba(148,163,184,0.12)" : "rgba(148,163,184,0.2)";

  const barOptions = useMemo(
    () => ({
      plugins: {
        legend: { labels: { color: chartTextColor, usePointStyle: true, boxWidth: 8 } },
      },
      scales: {
        x: { ticks: { color: chartTextColor }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: chartTextColor }, grid: { color: gridColor } },
      },
    }),
    [chartTextColor, gridColor]
  );

  const doughnutOptions = useMemo(
    () => ({
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: chartTextColor, usePointStyle: true, padding: 14, boxWidth: 8 },
        },
      },
    }),
    [chartTextColor]
  );

  const kpis = overview?.kpis || {};
  const recentTx = overview?.recentTransactions || [];
  const overallBudget = budgetsData?.overall;
  const goals = goalsData?.goals || [];

  return (
    <AppLayout
      title={`Welcome back, ${user?.name?.split(" ")[0] || "User"}`}
      subtitle="Here is your personal finance command center"
      actions={
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="hidden sm:block px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
          />
          <button
            onClick={() => {
              setEditingTx(null);
              setTxModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs sm:text-sm font-semibold shadow-md shadow-indigo-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      }
    >
      {loading && !overview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-3xl bg-white dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Empty-state Sample Data Banner */}
          {recentTx.length === 0 && (
            <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl shadow-indigo-500/20">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-2xl bg-white/15 shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-lg">Ready to explore FinTrack?</h2>
                  <p className="text-sm text-indigo-100 mt-0.5">
                    Add your first income or expense above, or load realistic sample data to see charts, budgets, and goals in action.
                  </p>
                </div>
              </div>
              <button
                onClick={handleSeedDemo}
                disabled={seeding}
                className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition shrink-0 disabled:opacity-60"
              >
                {seeding ? "Loading..." : "Load Sample Data"}
              </button>
            </div>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Net Balance
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-3 text-slate-900 dark:text-white">
                {formatCurrency(kpis.netWorthBalance, currency)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                Month net: <span className={kpis.netSavings >= 0 ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold"}>{formatCurrency(kpis.netSavings, currency)}</span>
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Monthly Income
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-3 text-emerald-600 dark:text-emerald-400">
                {formatCurrency(kpis.monthIncome, currency)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                Savings rate: <span className="font-semibold text-slate-700 dark:text-slate-200">{kpis.savingsRate || 0}%</span>
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Monthly Expenses
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-3 text-rose-600 dark:text-rose-400">
                {formatCurrency(kpis.monthExpense, currency)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                {kpis.transactionCount || 0} transactions in {formatMonthLabel(month)}
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Budget Status
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <PiggyBank className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-3 text-slate-900 dark:text-white">
                {overallBudget?.limit > 0
                  ? formatCurrency(overallBudget.remaining, currency)
                  : "Not Set"}
              </p>
              {overallBudget?.limit > 0 ? (
                <div className="mt-2">
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        overallBudget.percentUsed >= 100
                          ? "bg-rose-500"
                          : overallBudget.percentUsed >= 80
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, overallBudget.percentUsed)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {overallBudget.percentUsed}% of {formatCurrency(overallBudget.limit, currency)} used
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  Set a monthly cap below
                </p>
              )}
            </div>
          </div>

          {/* Quick Budget Bar + Smart Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleSetOverallBudget}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base">Monthly Overall Budget</h2>
                  <Link to="/budgets" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                    Manage all
                  </Link>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Current cap for {formatMonthLabel(month)}:{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {overallBudget?.limit > 0 ? formatCurrency(overallBudget.limit, currency) : "Unset"}
                  </strong>
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  placeholder="Enter monthly limit"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={savingBudget}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-60"
                >
                  {savingBudget ? "..." : "Set"}
                </button>
              </div>
            </form>

            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  Smart Financial Insights
                </h2>
                <Link to="/insights" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5">
                  Deep analytics <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {overview?.smartInsights?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {overview.smartInsights.slice(0, 4).map((ins, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border text-xs ${
                        ins.tone === "danger"
                          ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200"
                          : ins.tone === "warning"
                          ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200"
                          : ins.tone === "success"
                          ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        {ins.tone === "danger" && <AlertTriangle className="w-3.5 h-3.5" />}
                        {ins.title}
                      </p>
                      <p className="mt-1 opacity-90">{ins.detail}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Add transactions to receive automated spending insights, savings rate feedback, and budget projections.
                </p>
              )}
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-base">Income vs Expenses</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">6-month cash flow comparison</p>
                </div>
                <Link to="/insights" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Full Analytics
                </Link>
              </div>
              <ChartCanvas type="bar" data={trendChartData} options={barOptions} height={270} />
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
              <div className="mb-4">
                <h2 className="font-bold text-base">Expense Breakdown</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formatMonthLabel(month)} by category</p>
              </div>
              {overview?.expenseByCategory?.length > 0 ? (
                <ChartCanvas type="doughnut" data={categoryChartData} options={doughnutOptions} height={270} />
              ) : (
                <div className="h-[270px] flex items-center justify-center text-sm text-slate-400">
                  No expenses in {formatMonthLabel(month)} yet.
                </div>
              )}
            </div>
          </div>

          {/* Savings Goals Snapshot + Recent Transactions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Goals Card */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-base flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-500" />
                  Savings Goals
                </h2>
                <Link to="/goals" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  View all
                </Link>
              </div>
              {goals.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">No savings goals yet.</p>
                  <Link
                    to="/goals"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-xs font-semibold"
                  >
                    Create a Goal
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {goals.slice(0, 3).map((g) => (
                    <div key={g.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span className="truncate">{g.title}</span>
                        <span className="text-indigo-600 dark:text-indigo-400">{g.progress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${g.status === "completed" ? "bg-emerald-500" : "bg-indigo-600"}`}
                          style={{ width: `${g.progress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                        <span>{formatCurrency(g.currentAmount, currency)} saved</span>
                        <span>Target {formatCurrency(g.targetAmount, currency)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-base">Recent Transactions</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Your latest income & expense activity</p>
                </div>
                <Link to="/transactions" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  View all
                </Link>
              </div>

              {recentTx.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No transactions recorded yet. Click &ldquo;Add Transaction&rdquo; to get started.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wider text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <th className="pb-3 font-semibold">Description</th>
                        <th className="pb-3 font-semibold">Category</th>
                        <th className="pb-3 font-semibold">Date</th>
                        <th className="pb-3 font-semibold text-right">Amount</th>
                        <th className="pb-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {recentTx.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  tx.type === "income"
                                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600"
                                    : "bg-rose-50 dark:bg-rose-950/60 text-rose-600"
                                }`}
                              >
                                {tx.type === "income" ? (
                                  <ArrowUpRight className="w-4 h-4" />
                                ) : (
                                  <ArrowDownRight className="w-4 h-4" />
                                )}
                              </span>
                              <span className="font-medium text-slate-900 dark:text-slate-100">{tx.title}</span>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {tx.category}
                            </span>
                          </td>
                          <td className="py-3 pr-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {tx.date}
                          </td>
                          <td
                            className={`py-3 text-right font-semibold whitespace-nowrap ${
                              tx.type === "income"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-900 dark:text-white"
                            }`}
                          >
                            {tx.type === "income" ? "+" : "-"}
                            {formatCurrency(tx.amount, currency)}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => {
                                setEditingTx(tx);
                                setTxModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTx(tx.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition ml-1"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTx}
        initialData={editingTx}
        saving={savingTx}
      />
    </AppLayout>
  );
}
