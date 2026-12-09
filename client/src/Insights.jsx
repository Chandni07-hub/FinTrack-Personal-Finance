import React, { useCallback, useEffect, useMemo, useState } from "react";
import { TrendingUp, Sparkles, ArrowDownRight, CreditCard } from "lucide-react";
import AppLayout from "./components/AppLayout";
import ChartCanvas from "./components/ChartCanvas";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { apiFetch } from "./services/api";
import {
  CATEGORY_COLORS,
  currentMonthStr,
  formatCurrency,
  formatMonthLabel,
} from "./utils/format";

export default function Insights() {
  const { user, darkMode } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || "INR";

  const [month, setMonth] = useState(currentMonthStr());
  const [monthsRange, setMonthsRange] = useState(6);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch(`/analytics/overview?month=${month}&months=${monthsRange}`);
      setData(res);
    } catch (err) {
      showToast(err.message || "Failed to load analytics", "error");
    } finally {
      setLoading(false);
    }
  }, [month, monthsRange, showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const chartTextColor = darkMode ? "#cbd5e1" : "#475569";
  const gridColor = darkMode ? "rgba(148,163,184,0.12)" : "rgba(148,163,184,0.2)";

  const cashflowData = useMemo(() => {
    const trend = data?.monthlyTrend || [];
    return {
      labels: trend.map((m) => formatMonthLabel(m.month)),
      datasets: [
        {
          type: "bar",
          label: "Income",
          data: trend.map((m) => m.income),
          backgroundColor: "rgba(16, 185, 129, 0.8)",
          borderRadius: 6,
        },
        {
          type: "bar",
          label: "Expenses",
          data: trend.map((m) => m.expense),
          backgroundColor: "rgba(244, 63, 94, 0.8)",
          borderRadius: 6,
        },
        {
          type: "line",
          label: "Net Savings",
          data: trend.map((m) => m.savings),
          borderColor: "#6366f1",
          backgroundColor: "#6366f1",
          tension: 0.35,
          pointRadius: 4,
        },
      ],
    };
  }, [data]);

  const dailyData = useMemo(() => {
    const daily = data?.dailySpending || [];
    return {
      labels: daily.map((d) => d.day),
      datasets: [
        {
          label: "Daily Spending",
          data: daily.map((d) => d.amount),
          borderColor: "#8b5cf6",
          backgroundColor: "rgba(139, 92, 246, 0.16)",
          fill: true,
          tension: 0.35,
          pointRadius: 2,
        },
      ],
    };
  }, [data]);

  const categoryData = useMemo(() => {
    const cats = data?.expenseByCategory || [];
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
  }, [data]);

  const paymentData = useMemo(() => {
    const methods = data?.paymentMethods || [];
    return {
      labels: methods.map((m) => m.method),
      datasets: [
        {
          label: "Spent",
          data: methods.map((m) => m.amount),
          backgroundColor: ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#64748b"],
          borderRadius: 8,
        },
      ],
    };
  }, [data]);

  const axisOptions = useMemo(
    () => ({
      plugins: { legend: { labels: { color: chartTextColor, usePointStyle: true } } },
      scales: {
        x: { ticks: { color: chartTextColor }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: chartTextColor }, grid: { color: gridColor } },
      },
    }),
    [chartTextColor, gridColor]
  );

  const kpis = data?.kpis || {};

  return (
    <AppLayout
      title="Analytics & Insights"
      subtitle="Deep dive into cash flow trends, category distribution, and daily spending habits"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={monthsRange}
            onChange={(e) => setMonthsRange(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
          >
            <option value={3}>Last 3 Months</option>
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months</option>
          </select>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
          />
        </div>
      }
    >
      {loading && !data ? (
        <div className="p-10 text-center text-slate-400">Loading analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Savings Rate</p>
              <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {kpis.savingsRate || 0}%
              </p>
              <p className="text-xs text-slate-400 mt-1">Net {formatCurrency(kpis.netSavings, currency)}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Avg. Daily Spend</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(kpis.avgDailySpend, currency)}</p>
              <p className="text-xs text-slate-400 mt-1">
                Projected month: {formatCurrency(kpis.projectedMonthSpend, currency)}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">MoM Expense Change</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  kpis.momChange === null
                    ? "text-slate-600"
                    : kpis.momChange > 0
                    ? "text-rose-600"
                    : "text-emerald-600"
                }`}
              >
                {kpis.momChange === null ? "N/A" : `${kpis.momChange > 0 ? "+" : ""}${kpis.momChange}%`}
              </p>
              <p className="text-xs text-slate-400 mt-1">Compared to previous month</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Goal Funding</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {formatCurrency(kpis.totalGoalSaved, currency)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                of {formatCurrency(kpis.totalGoalTarget, currency)} target
              </p>
            </div>
          </div>

          {/* Primary Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-bold text-base flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Income, Expense & Net Savings
              </h2>
              <p className="text-xs text-slate-500 mb-4">{monthsRange}-month cash flow trajectory</p>
              <ChartCanvas type="bar" data={cashflowData} options={axisOptions} height={290} />
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-bold text-base mb-1">Daily Spending Trend ({formatMonthLabel(month)})</h2>
              <p className="text-xs text-slate-500 mb-4">Day-by-day expense velocity</p>
              <ChartCanvas type="line" data={dailyData} options={axisOptions} height={290} />
            </div>
          </div>

          {/* Secondary Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-bold text-base mb-1">Expense Categories</h2>
              <p className="text-xs text-slate-500 mb-4">{formatMonthLabel(month)} share</p>
              {data?.expenseByCategory?.length > 0 ? (
                <ChartCanvas
                  type="doughnut"
                  data={categoryData}
                  options={{
                    cutout: "65%",
                    plugins: { legend: { position: "bottom", labels: { color: chartTextColor, usePointStyle: true } } },
                  }}
                  height={260}
                />
              ) : (
                <div className="h-[260px] flex items-center justify-center text-sm text-slate-400">
                  No category expenses for {formatMonthLabel(month)}.
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-bold text-base flex items-center gap-2 mb-1">
                <CreditCard className="w-4 h-4 text-indigo-500" />
                Payment Methods
              </h2>
              <p className="text-xs text-slate-500 mb-4">Spending by payment channel</p>
              {data?.paymentMethods?.length > 0 ? (
                <ChartCanvas type="bar" data={paymentData} options={axisOptions} height={260} />
              ) : (
                <div className="h-[260px] flex items-center justify-center text-sm text-slate-400">
                  No payment data yet.
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="font-bold text-base flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                Top Expenses ({formatMonthLabel(month)})
              </h2>
              {data?.topExpenses?.length > 0 ? (
                <div className="space-y-3">
                  {data.topExpenses.map((e) => (
                    <div key={e.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                          <ArrowDownRight className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{e.title}</p>
                          <p className="text-xs text-slate-500">{e.category} • {e.date}</p>
                        </div>
                      </div>
                      <span className="font-bold text-sm text-rose-600 dark:text-rose-400 shrink-0 ml-2">
                        {formatCurrency(e.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-10 text-center">No expenses in this period.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
