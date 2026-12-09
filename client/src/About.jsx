import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, PieChart, Target, ArrowRight } from "lucide-react";

export default function About() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <section className="max-w-6xl mx-auto px-6 py-16 sm:py-24 flex flex-col md:flex-row items-center gap-12 flex-1">
        <div className="w-full md:w-1/2 grid grid-cols-1 gap-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <PieChart className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base">Real-Time Analytics</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Interactive monthly trends, category splits, and daily spending velocity powered by MongoDB aggregations.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base">Budgets & Savings Goals</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Track category caps, receive proactive overspend notifications, and fund long-term milestones.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base">Private & Secure</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Your financial records are authenticated with JWT and bcrypt password hashing.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full md:w-1/2 text-center md:text-left">
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-4">
            About FinTrack
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-6 text-slate-900 dark:text-white">
            Built to simplify your finances
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
            Welcome to <span className="font-semibold text-indigo-600 dark:text-indigo-400">FinTrack Expense Tracker</span> — your complete personal finance management platform for tracking income, controlling daily expenses, managing budgets, and achieving savings goals.
          </p>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
            Whether you are a student, working professional, or freelancer, FinTrack turns raw transactions into clear insights and exportable PDF & Excel reports.
          </p>
          <div className="flex flex-wrap gap-3 justify-center md:justify-start">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-lg shadow-indigo-500/20"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/feedback"
              className="px-6 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Share Feedback
            </Link>
          </div>
        </div>
      </section>

      <footer className="text-center py-5 text-sm border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500">
        © {new Date().getFullYear()} FinTrack Expense Tracker. Built to simplify your finances.
      </footer>
    </div>
  );
}
