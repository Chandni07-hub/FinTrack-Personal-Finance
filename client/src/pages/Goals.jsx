import React, { useCallback, useEffect, useState } from "react";
import { Plus, Target, Trash2, CheckCircle2, Calendar, Coins, X } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiFetch } from "../services/api";
import { GOAL_CATEGORIES, formatCurrency } from "../utils/format";

export default function Goals() {
  const { user, refreshNotifications } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || "INR";

  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ count: 0, completedCount: 0, totalTarget: 0, totalSaved: 0, overallProgress: 0 });
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "Emergency Fund",
    targetAmount: "",
    currentAmount: "",
    targetDate: "",
    notes: "",
  });

  const [contribModal, setContribModal] = useState(null);
  const [contribAmount, setContribAmount] = useState("");
  const [contribNote, setContribNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadGoals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/goals");
      setGoals(res.goals || []);
      setSummary(res.summary || { count: 0, completedCount: 0, totalTarget: 0, totalSaved: 0, overallProgress: 0 });
    } catch (err) {
      showToast(err.message || "Failed to load savings goals", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await apiFetch("/goals", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          targetAmount: Number(form.targetAmount),
          currentAmount: Number(form.currentAmount || 0),
        }),
      });
      showToast("Savings goal created!", "success");
      setCreateOpen(false);
      setForm({ title: "", category: "Emergency Fund", targetAmount: "", currentAmount: "", targetDate: "", notes: "" });
      await loadGoals();
      await refreshNotifications();
    } catch (err) {
      showToast(err.message || "Failed to create goal", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribModal) return;
    try {
      setSaving(true);
      await apiFetch(`/goals/${contribModal.id}/contribute`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(contribAmount),
          note: contribNote,
        }),
      });
      showToast("Goal updated!", "success");
      setContribModal(null);
      setContribAmount("");
      setContribNote("");
      await loadGoals();
      await refreshNotifications();
    } catch (err) {
      showToast(err.message || "Failed to update goal", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await apiFetch(`/goals/${id}`, { method: "DELETE" });
      showToast("Goal deleted.", "info");
      await loadGoals();
    } catch (err) {
      showToast(err.message || "Failed to delete goal", "error");
    }
  };

  return (
    <AppLayout
      title="Savings Goals"
      subtitle="Plan milestones, track contributions, and celebrate when you hit 100%"
      actions={
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shadow-md shadow-indigo-500/20"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      }
    >
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Saved</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {formatCurrency(summary.totalSaved, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Target</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(summary.totalTarget, currency)}</p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Overall Progress</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {summary.overallProgress}%
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Completed Goals</p>
            <p className="text-2xl font-bold mt-1">
              {summary.completedCount} / {summary.count}
            </p>
          </div>
        </div>

        {/* Goals List */}
        {loading ? (
          <div className="p-10 text-center text-slate-400">Loading goals...</div>
        ) : goals.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center">
            <Target className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg">No savings goals yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
              Create your first target for an emergency fund, travel, or major purchase.
            </p>
            <button
              onClick={() => setCreateOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Create First Goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {goals.map((g) => (
              <div
                key={g.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300">
                        {g.category}
                      </span>
                      <h3 className="text-lg font-bold mt-2">{g.title}</h3>
                    </div>
                    <button
                      onClick={() => handleDeleteGoal(g.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {g.notes && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{g.notes}</p>}

                  <div className="mt-4">
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <span>{formatCurrency(g.currentAmount, currency)}</span>
                      <span className="text-slate-500">of {formatCurrency(g.targetAmount, currency)}</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          g.status === "completed" ? "bg-emerald-500" : "bg-gradient-to-r from-indigo-500 to-violet-500"
                        }`}
                        style={{ width: `${g.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-2">
                      <span>{g.progress}% complete</span>
                      <span>
                        {g.status === "completed"
                          ? "Achieved!"
                          : `${formatCurrency(g.remaining, currency)} to go`}
                      </span>
                    </div>
                  </div>

                  {g.targetDate && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {g.targetDate}
                      </span>
                      {g.suggestedMonthly > 0 && g.status !== "completed" && (
                        <span>Need ~{formatCurrency(g.suggestedMonthly, currency)}/mo</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {g.status === "completed" ? (
                    <div className="w-full py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Goal Completed
                    </div>
                  ) : (
                    <button
                      onClick={() => setContribModal(g)}
                      className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Coins className="w-4 h-4" />
                      Add Contribution
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Goal Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-bold text-lg">New Savings Goal</h2>
              <button onClick={() => setCreateOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Goal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Emergency Fund, New Laptop"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {GOAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Target Date</label>
                  <input
                    type="date"
                    value={form.targetDate}
                    onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Target Amount</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="100000"
                    value={form.targetAmount}
                    onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Starting Saved</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.currentAmount}
                    onChange={(e) => setForm((f) => ({ ...f, currentAmount: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Optional plan or reminder"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribution Modal */}
      {contribModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-bold text-base truncate">Contribute to {contribModal.title}</h2>
              <button onClick={() => setContribModal(null)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleContribute} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Amount (positive to add, negative to withdraw)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g., 5000"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Note</label>
                <input
                  type="text"
                  placeholder="e.g., Bonus allocation"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContribModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Update Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
