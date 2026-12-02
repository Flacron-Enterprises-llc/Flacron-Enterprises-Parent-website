"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Newspaper, Inbox, AppWindow } from "lucide-react";

const highlights = [
  { icon: Newspaper, text: "Publish blog posts that go straight to LinkedIn" },
  { icon: Inbox, text: "Follow up on leads, demos and custom orders" },
  { icon: AppWindow, text: "Keep every Flacron product page up to date" },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.push("/admin");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error === "Invalid password" ? "That password is not correct." : data.error || "Sign-in failed.");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setLoading(false);
  }

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-[#001a3f] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#FE4705]/30 blur-3xl" />

        <div className="relative flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny local image */}
          <img src="/brand/fe-mark-dark-128.png" alt="" width={36} height={40} className="h-10 w-auto" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-xl font-bold tracking-[0.03em]">FLACRON</span>
            <span className="mt-1 font-display text-[11px] font-medium tracking-[0.32em] text-[#ff8a55]">ENTERPRISES</span>
          </span>
        </div>

        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-[-0.02em]">Everything behind flacronenterprises.com, in one place.</h2>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] text-slate-300">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Icon size={17} className="text-[#ff8a55]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-slate-400">© {new Date().getFullYear()} Flacron Enterprises LLC</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny local image */}
            <img src="/brand/fe-mark-128.png" alt="" width={32} height={35} className="h-9 w-auto" />
            <span className="font-display text-lg font-bold tracking-[0.03em] text-slate-900">FLACRON</span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-slate-900">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to the Flacron admin dashboard.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 pr-11 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#FE4705] focus:outline-none focus:ring-4 focus:ring-[#FE4705]/15"
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !password}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FE4705] text-sm font-semibold text-[#0a1a33] shadow-[0_6px_16px_-6px_rgba(254,71,5,0.6)] transition hover:bg-[#ff5c1a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <>Sign in <ArrowRight size={16} /></>}
            </button>
          </form>

          <Link href="/" className="mt-8 inline-block text-sm font-medium text-slate-500 transition-colors hover:text-slate-900">
            ← Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}
