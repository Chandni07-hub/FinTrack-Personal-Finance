import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiFetch } from "../services/api";

export default function Notifications() {
  const { setUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const q = filter === "unread" ? "?unreadOnly=true" : "";
      const data = await apiFetch(`/notifications${q}`);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      showToast(err.message || "Failed to load notifications", "error");
    } finally {
      setLoading(false);
    }
  }, [filter, setUnreadCount, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      await loadNotifications();
    } catch (err) {
      showToast(err.message || "Failed to update notification", "error");
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch("/notifications/read-all", { method: "PATCH" });
      showToast("All notifications marked as read.", "success");
      await loadNotifications();
    } catch (err) {
      showToast(err.message || "Failed to mark all read", "error");
    }
  };

  const deleteNotification = async (id) => {
    try {
      await apiFetch(`/notifications/${id}`, { method: "DELETE" });
      await loadNotifications();
    } catch (err) {
      showToast(err.message || "Failed to delete notification", "error");
    }
  };

  const severityIcon = (severity) => {
    if (severity === "danger") return <XCircle className="w-5 h-5 text-rose-500" />;
    if (severity === "warning") return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    if (severity === "success") return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
    return <Info className="w-5 h-5 text-indigo-500" />;
  };

  return (
    <AppLayout
      title="Notifications"
      subtitle="Budget alerts, savings milestones, and unusual spending warnings"
      actions={
        <button
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          <CheckCheck className="w-4 h-4 text-indigo-600" />
          Mark all read
        </button>
      }
    >
      <div className="space-y-5 max-w-4xl">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {["all", "unread"].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                filter === tab
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-slate-400">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">No notifications</p>
              <p className="text-xs text-slate-500 mt-1">
                Budget warnings, goal milestones, and alerts will appear here automatically.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 transition ${
                  !n.isRead ? "bg-indigo-50/40 dark:bg-indigo-950/20" : ""
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="mt-0.5 shrink-0">{severityIcon(n.severity)}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{n.title}</h3>
                      {!n.isRead && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                      {n.link && (
                        <Link to={n.link} className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                          View details
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && (
                    <button
                      onClick={() => markRead(n.id)}
                      title="Mark as read"
                      className="p-2 rounded-xl text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(n.id)}
                    title="Delete"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
