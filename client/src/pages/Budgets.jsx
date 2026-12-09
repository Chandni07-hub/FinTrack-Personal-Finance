import React, { useCallback, useEffect, useState } from "react";
import { PiggyBank, Plus, Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiFetch } from "../services/api";
import {
  EXPENSE_CATEGORIES,
  currentMonthStr,
  formatCurrency,
  formatMonthLabel,
} from "../utils/format";

export default function Budgets() {
  const { user, refreshNotifications } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || "INR";

  const [month, setMonth] = useState(currentMonthStr());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    category: "Overall",
    limit: "",
    alertThreshold: 80,
  });

  const loadBudgets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch(`/budgets?month=${month}`);
      setData(res);
    } catch (err) {
      showToast(err.message || "Failed to load budgets", "error");
    } finally {
      setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const limit = Number(form.limit);
    if (!Number.isFinite(limit) || limit <= 0) {
      showToast("Enter a valid positive budget limit.", "warning");
      return;
    }
    try {
      setSaving(true);
      await apiFetch("/budgets", {
        method: "POST",
        body: JSON.stringify({
          category: form.category,
          month,
          limit,
          alertThreshold: Number(form.alertThreshold) || 80,
        }),
      });
      showToast(`${form.category} budget saved for ${formatMonthLabel(month)}.`, "success");
      setForm((f) => ({ ...f, limit: "" }));
      await loadBudgets();
      await refreshNotifications();
    } catch (err) {
      showToast(err.message || "Failed to save budget", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/budgets/${id}`, { method: "DELETE" });
      showToast("Budget removed.", "info");
      await loadBudgets();
    } catch (err) {
      showToast(err.message || "Failed to delete budget", "error");
    }
  };

  const overall = data?.overall;
  const budgets = data?.budgets || [];

  return (
    <AppLayout
      title="Smart Budgets"
      subtitle="Set monthly spending limits overall and per category with automated alerts"
      actions={
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold"
        />
      }
    >
      <div className="space-y-6">
        {/* Overall Monthly Budget Hero */}
        {overall && (
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold">
                  <PiggyBank className="w-3.5 h-3.5" />
                  {formatMonthLabel(month)} Overall Budget
                </span>
                <div className="mt-4 flex items-baseline gap-3">
                  <h2 className="text-3xl sm:text-4xl font-extrabold">
                    {formatCurrency(overall.spent, currency)}
                  </h2>
                  <span className="text-sm text-indigo-200">
                    of {overall.limit > 0 ? formatCurrency(overall.limit, currency) : "No cap set"}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1">
                  {overall.limit > 0
                    ? overall.remaining >= 0
                      ? `${formatCurrency(overall.remaining, currency)} remaining this month`
                      : `Exceeded by ${formatCurrency(Math.abs(overall.remaining), currency)}`
                    : "Use the form below to set your monthly overall spending limit."}
                </p>
              </div>

              {overall.limit > 0 && (
                <div className="w-full md:w-72">
                  <div className="flex justify-between text-xs font-semibold mb-2">
                    <span>Usage</span>
                    <span>{overall.percentUsed}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        overall.percentUsed >= 100
                          ? "bg-rose-400"
                          : overall.percentUsed >= 80
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                      style={{ width: `${Math.min(100, overall.percentUsed)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create / Update Budget Form */}
        <form
          onSubmit={handleSaveBudget}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6"
        >
          <h3 className="font-bold text-base mb-4">Set or Update Budget</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="Overall">Overall Monthly Budget</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Monthly Limit</label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g., 10000"
                value={form.limit}
                onChange={(e) => setForm((f) => ({ ...f, limit: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                Alert Threshold ({form.alertThreshold}%)
              </label>
              <input
                type="range"
                min="50"
                max="100"
                step="5"
                value={form.alertThreshold}
                onChange={(e) => setForm((f) => ({ ...f, alertThreshold: Number(e.target.value) }))}
                className="w-full accent-indigo-600"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? "Saving..." : "Save Budget"}
            </button>
          </div>
        </form>

        {/* Budget Cards Grid */}
        {loading ? (
          <div className="p-10 text-center text-slate-400">Loading budgets...</div>
        ) : budgets.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500 dark:text-slate-400">
            No category budgets configured for {formatMonthLabel(month)} yet. Add one above!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {budgets.map((b) => (
              <div
                key={b.id || b.category}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {b.category === "Overall" ? "Overall Cap" : "Category Budget"}
                    </span>
                    <h4 className="text-lg font-bold mt-0.5">{b.category}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        b.status === "exceeded"
                          ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600"
                          : b.status === "warning"
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600"
                          : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600"
                      }`}
                    >
                      {b.status === "exceeded" || b.status === "warning" ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {b.percentUsed}%
                    </span>
                    {b.id && (
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete budget"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-semibold">{formatCurrency(b.spent, currency)} spent</span>
                    <span className="text-slate-500">Limit {formatCurrency(b.limit, currency)}</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        b.status === "exceeded"
                          ? "bg-rose-500"
                          : b.status === "warning"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-2">
                    <span>
                      {b.remaining >= 0
                        ? `${formatCurrency(b.remaining, currency)} left`
                        : `Over by ${formatCurrency(Math.abs(b.remaining), currency)}`}
                    </span>
                    <span>Alert at {b.alertThreshold}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
