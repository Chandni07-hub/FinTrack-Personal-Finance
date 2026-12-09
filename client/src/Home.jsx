import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  PiggyBank,
  FileSpreadsheet,
  ShieldCheck,
  Target,
  BellRing,
  ArrowRight,
  Star,
} from "lucide-react";
import { useAuth } from "./context/AuthContext";

const FEATURES = [
  {
    title: "Expense & Income Insights",
    desc: "Visualize cash flow, category trends, and daily spending velocity with interactive charts.",
    icon: BarChart3,
    color: "from-indigo-500 to-blue-500",
    to: "/insights",
  },
  {
    title: "Smart Budgeting",
    desc: "Set monthly overall and category budgets with automated threshold alerts.",
    icon: PiggyBank,
    color: "from-emerald-500 to-teal-500",
    to: "/budgets",
  },
  {
    title: "PDF & Excel Reports",
    desc: "Export filtered multi-sheet Excel workbooks, formatted PDF statements, and CSVs.",
    icon: FileSpreadsheet,
    color: "from-violet-500 to-purple-500",
    to: "/reports",
  },
];

const CHOOSE_CARDS = [
  {
    title: "Unified Finance Dashboard",
    desc: "Track income, expenses, budgets, and savings goals in one clean workspace.",
    icon: Target,
  },
  {
    title: "Secure & Encrypted",
    desc: "Protected with hashed credentials, JWT authentication, and isolated MongoDB data.",
    icon: ShieldCheck,
  },
  {
    title: "Proactive Alerts",
    desc: "Get notified before you overspend and celebrate savings goal milestones.",
    icon: BellRing,
  },
];

const HERO_TEXTS = [
  "Unlock Financial Clarity",
  "Track Every Expense & Income",
  "Achieve Your Savings Goals",
  "Master Your Monthly Budget",
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const heroInterval = setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_TEXTS.length);
    }, 2800);
    return () => clearInterval(heroInterval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <main className="flex-grow">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/80 via-white to-slate-50 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950 px-6 py-16 sm:py-24">
          <div className="max-w-6xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-6">
              Full-Stack Personal Finance Management
            </span>

            <h1
              className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white transition-all duration-500 min-h-[3.5rem] sm:min-h-[4.5rem]"
              aria-live="polite"
            >
              {HERO_TEXTS[heroIndex]}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Know exactly where your money goes. Track income and expenses, enforce smart budgets,
              fund your savings goals, and export professional PDF & Excel reports.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => navigate(user ? "/dashboard" : "/signup")}
                id="getStartedBtn"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold shadow-xl shadow-indigo-500/25 transition"
              >
                {user ? "Go to Dashboard" : "Get Started Free"}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/about"
                className="px-6 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Learn More
              </Link>
            </div>

            {/* FEATURES */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 text-left">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    onClick={() => navigate(f.to)}
                    className="group p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.color} text-white flex items-center justify-center mb-5 shadow-md`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-lg mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      {f.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* WHY CHOOSE US */}
        <section className="bg-white dark:bg-slate-900/50 py-16 sm:py-20 px-6 border-y border-slate-200/70 dark:border-slate-800">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">
              Why Choose FinTrack Expense Tracker?
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              {CHOOSE_CARDS.map((c) => {
                const Icon = c.icon;
                return (
                  <div
                    key={c.title}
                    className="p-7 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:shadow-lg transition"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{c.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{c.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* EMPOWER SECTION */}
        <section className="py-16 sm:py-20 px-6 max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className="max-w-lg text-center lg:text-left">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight">
              Empowering Your Financial Goals
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg mb-6">
              Take control of your finances with intelligent tools that help you save more, stay under
              budget, and spot spending patterns early.
            </p>
            <Link
              to={user ? "/goals" : "/signup"}
              id="learnMoreBtn"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white font-semibold hover:opacity-90 transition"
            >
              Start Tracking Goals
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="relative w-full max-w-md">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-7 space-y-6">
              <div>
                <div className="flex justify-between font-semibold text-sm mb-2">
                  <span>Monthly Savings Rate</span>
                  <span className="text-emerald-600">85%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                  <div className="bg-emerald-500 h-2.5 rounded-full" style={{ width: "85%" }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-sm mb-2">
                  <span>Budget Adherence</span>
                  <span className="text-indigo-600">92%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                  <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: "92%" }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-sm mb-2">
                  <span>Emergency Fund Goal</span>
                  <span className="text-amber-500">78%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                  <div className="bg-amber-500 h-2.5 rounded-full" style={{ width: "78%" }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="bg-slate-100/70 dark:bg-slate-900/40 py-16 px-6 border-t border-slate-200/70 dark:border-slate-800">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-extrabold mb-2">Loved by Smart Savers</h2>
              <p className="text-slate-600 dark:text-slate-400">See what our community has to say</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  name: "Sarah Khan",
                  role: "Business Owner",
                  initial: "S",
                  quote:
                    "FinTrack transformed how I manage my cash flow. The category charts and PDF reports are awesome!",
                },
                {
                  name: "Manjot Mann",
                  role: "Software Engineer",
                  initial: "M",
                  quote:
                    "Finally an app that combines budgets, savings goals, and income tracking in one fast dashboard.",
                },
                {
                  name: "Rahul Vaid",
                  role: "Product Manager",
                  initial: "R",
                  quote:
                    "The budget threshold alerts saved me from overspending twice this quarter. Truly effortless!",
                },
              ].map((t) => (
                <div
                  key={t.name}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-3xl p-7"
                >
                  <div className="flex gap-1 text-amber-400 mb-4">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="italic text-slate-600 dark:text-slate-300 text-sm mb-6">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-tr from-indigo-600 to-violet-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-semibold text-sm">
                      {t.initial}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">{t.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white dark:bg-slate-950 text-center py-6 text-slate-500 dark:text-slate-400 text-sm border-t border-slate-200 dark:border-slate-800">
        © {new Date().getFullYear()} FinTrack Expense Tracker. All rights reserved.
      </footer>
    </div>
  );
}
