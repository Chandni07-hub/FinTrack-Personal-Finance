import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Mail, MapPin, Phone, Clock, ArrowLeft } from "lucide-react";
import { useToast } from "./context/ToastContext";

export default function Contact() {
  const { showToast } = useToast();
  const [time, setTime] = useState("");
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      setTime(
        `${hours.toString().padStart(2, "0")}:${minutes
          .toString()
          .padStart(2, "0")}:${seconds.toString().padStart(2, "0")} ${ampm}`
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) setGreeting("Good Morning! Have a great day ahead!");
      else if (hour < 18) setGreeting("Good Afternoon! Keep going strong!");
      else if (hour < 21) setGreeting("Good Evening! Hope your day was productive!");
      else setGreeting("Good Night! Don't forget to rest well.");
    };
    updateGreeting();
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, []);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied ${text} to clipboard!`, "success");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 via-indigo-50/60 to-violet-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 text-slate-900 dark:text-slate-100">
      <div className="text-center mb-6">
        <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{greeting}</p>
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 mt-1">
          <Clock className="w-4 h-4" />
          {time}
        </p>
      </div>

      <div className="w-full max-w-2xl rounded-3xl p-8 sm:p-10 shadow-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold">Contact Us</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            We&apos;d love to hear from you. Reach out anytime!
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <button
            onClick={() => copyToClipboard("+91 9805206581")}
            className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition group"
          >
            <Phone className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto mb-2" />
            <p className="text-xs font-semibold uppercase text-slate-400">Phone</p>
            <p className="text-sm font-semibold mt-1 flex items-center justify-center gap-1.5">
              +91 9805206581
              <Copy className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100" />
            </p>
          </button>

          <button
            onClick={() => copyToClipboard("kashava595@gmail.com")}
            className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition group"
          >
            <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto mb-2" />
            <p className="text-xs font-semibold uppercase text-slate-400">Email</p>
            <p className="text-sm font-semibold mt-1 flex items-center justify-center gap-1.5 break-all">
              kashava595@gmail.com
              <Copy className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 shrink-0" />
            </p>
          </button>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <MapPin className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto mb-2" />
            <p className="text-xs font-semibold uppercase text-slate-400">Address</p>
            <p className="text-sm font-semibold mt-1">1002 West 5th Ave, New York</p>
          </div>
        </div>

        <div className="mt-10 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md hover:opacity-95 transition text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back Home
          </Link>
          <Link
            to="/feedback"
            className="rounded-xl px-6 py-2.5 font-semibold border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Send Feedback
          </Link>
        </div>

        <div className="mt-8 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} FinTrack Expense Tracker | All Rights Reserved
        </div>
      </div>
    </div>
  );
}
