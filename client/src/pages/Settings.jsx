import React, { useState } from "react";
import { Save, Shield, Sparkles, User } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiFetch } from "../services/api";

export default function Settings() {
  const { user, updateProfile, darkMode, toggleDarkMode, refreshNotifications } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    currency: user?.currency || "INR",
    monthlyBudget: user?.monthlyBudget ?? 0,
    budgetAlertThreshold: user?.preferences?.budgetAlertThreshold ?? 80,
  });

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await updateProfile({
        name: profileForm.name,
        currency: profileForm.currency,
        monthlyBudget: Number(profileForm.monthlyBudget || 0),
        preferences: {
          darkMode,
          budgetAlertThreshold: Number(profileForm.budgetAlertThreshold || 80),
        },
      });
      showToast("Profile settings updated.", "success");
    } catch (err) {
      showToast(err.message || "Failed to update settings", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      showToast("New password must be at least 6 characters.", "warning");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast("Passwords do not match.", "warning");
      return;
    }
    try {
      setSavingPw(true);
      await updateProfile({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("Password changed successfully.", "success");
    } catch (err) {
      showToast(err.message || "Failed to change password", "error");
    } finally {
      setSavingPw(false);
    }
  };

  const handleSeedSample = async () => {
    try {
      setSeeding(true);
      await apiFetch("/demo/seed", {
        method: "POST",
        body: JSON.stringify({ force: true }),
      });
      await refreshNotifications();
      showToast("Sample transactions, budgets, and goals added!", "success");
    } catch (err) {
      showToast(err.message || "Failed to seed sample data", "error");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AppLayout title="Settings" subtitle="Manage your profile, currency, budget alerts, and security">
      <div className="max-w-3xl space-y-6">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <User className="w-4 h-4 text-indigo-500" />
            <h2 className="font-bold text-base">Profile & Preferences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Display Currency</label>
              <select
                value={profileForm.currency}
                onChange={(e) => setProfileForm((f) => ({ ...f, currency: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Default Monthly Budget
              </label>
              <input
                type="number"
                min="0"
                value={profileForm.monthlyBudget}
                onChange={(e) => setProfileForm((f) => ({ ...f, monthlyBudget: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Budget Alert Threshold ({profileForm.budgetAlertThreshold}%)
              </label>
              <input
                type="range"
                min="50"
                max="100"
                step="5"
                value={profileForm.budgetAlertThreshold}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, budgetAlertThreshold: Number(e.target.value) }))
                }
                className="w-full max-w-xs accent-indigo-600"
              />
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Theme: {darkMode ? "Dark Mode" : "Light Mode"}
            </button>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Shield className="w-4 h-4 text-indigo-500" />
            <h2 className="font-bold text-base">Security & Password</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Confirm Password</label>
              <input
                type="password"
                required
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPw}
              className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {savingPw ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              Demo & Sample Financial Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Populate realistic sample transactions, budgets, and savings goals to preview analytics and reports.
            </p>
          </div>
          <button
            onClick={handleSeedSample}
            disabled={seeding}
            className="px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-sm font-semibold shrink-0 disabled:opacity-60"
          >
            {seeding ? "Seeding..." : "Add Sample Data"}
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
