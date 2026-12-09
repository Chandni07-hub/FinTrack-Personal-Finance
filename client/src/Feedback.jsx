import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquareHeart, Star, Send } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { apiFetch } from "./services/api";

export default function Feedback() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    rating: 5,
    feedback: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, rating, feedback } = formData;
    if (!name.trim() || !email.trim() || !feedback.trim()) {
      showToast("Please fill out all fields.", "warning");
      return;
    }

    try {
      setLoading(true);
      await apiFetch("/feedback", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          rating,
          message: feedback.trim(),
        }),
      });
      showToast("Thank you! Your feedback has been saved.", "success");
      setFormData((f) => ({ ...f, feedback: "", rating: 5 }));
    } catch (err) {
      showToast(err.message || "Failed to submit feedback.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 via-indigo-50/60 to-violet-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
            <MessageSquareHeart className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">We Value Your Feedback</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Help us improve FinTrack by sharing your thoughts.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-semibold text-slate-500 mb-1">
              Your Name
            </label>
            <input
              id="name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
              placeholder="Enter your name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-500 mb-1">
              Your Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData((f) => ({ ...f, email: e.target.value }))}
              placeholder="Enter your email"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Experience Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFormData((f) => ({ ...f, rating: star }))}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 transition ${
                      star <= formData.rating
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-300 dark:text-slate-700"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="feedback" className="block text-xs font-semibold text-slate-500 mb-1">
              Your Feedback
            </label>
            <textarea
              id="feedback"
              rows={4}
              required
              value={formData.feedback}
              onChange={(e) => setFormData((f) => ({ ...f, feedback: e.target.value }))}
              placeholder="Write your feedback here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {loading ? "Submitting..." : "Submit Feedback"}
          </button>

          <Link
            to="/"
            className="block w-full text-center py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Back to Home
          </Link>
        </form>
      </div>
    </div>
  );
}
