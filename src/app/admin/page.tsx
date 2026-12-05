"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AppWindow, Rocket, Plus, RefreshCw, ExternalLink, Inbox, Building2, Newspaper, Rss, ArrowRight, PenSquare, Layers,
} from "lucide-react";
import type { AppDefinition } from "@/data/apps";
import { categoryLabel, isLive, type BlogPost } from "@/lib/blog";
import { GROWTH_ENGINE_BLOG_URL } from "@/lib/growth-engine";

const APP_STATUS: Record<string, { label: string; cls: string }> = {
  live: { label: "Live", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  beta: { label: "Beta", cls: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  "coming-soon": { label: "Coming soon", cls: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  internal: { label: "Internal", cls: "bg-slate-100 text-slate-600 ring-slate-500/20" },
};

function postStatus(p: BlogPost) {
  if (p.status === "draft") return { label: "Draft", cls: "bg-slate-100 text-slate-600 ring-slate-500/20" };
  if (!isLive(p)) return { label: "Scheduled", cls: "bg-blue-50 text-blue-700 ring-blue-600/20" };
  return { label: "Published", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function AdminDashboard() {
  const [apps, setApps] = useState<AppDefinition[]>([]);
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");
  const [newLeads, setNewLeads] = useState<number | null>(null);
  const [customerCount, setCustomerCount] = useState<number | null>(null);

  async function loadApps() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/apps");
      if (res.ok) setApps(await res.json());
    } finally {
      setLoading(false);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    setSeedMsg("");
    const res = await fetch("/api/admin/seed", { method: "POST" });
    const data = await res.json();
    setSeeding(false);
    setSeedMsg(res.ok ? `Imported ${data.seeded} apps into Firebase.` : data.error || "Import failed.");
    if (res.ok) loadApps();
  }

  useEffect(() => {
    loadApps();
    fetch("/api/admin/blog")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => setPosts([]));
    fetch("/api/admin/leads")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setNewLeads(data.filter((l: { status: string }) => l.status === "new").length);
      })
      .catch(() => {});
    fetch("/api/admin/customers")
      .then((r) => r.json())
      .then((data) => setCustomerCount((data.customers || []).length))
      .catch(() => {});
  }, []);

  const published = posts?.filter((p) => isLive(p)).length;
  const stats = [
    { label: "Published posts", value: published ?? "—", hint: posts ? `${posts.length - (published ?? 0)} draft or scheduled` : "", icon: Newspaper, tint: "bg-orange-50 text-[#c23a00]", href: "/admin/blog" },
    { label: "New leads", value: newLeads ?? "—", hint: "Waiting for a reply", icon: Inbox, tint: "bg-sky-50 text-sky-700", href: "/admin/leads" },
    { label: "Live apps", value: loading ? "—" : apps.filter((a) => a.status === "live").length, hint: loading ? "" : `${apps.length} apps in total`, icon: Rocket, tint: "bg-emerald-50 text-emerald-700", href: "/admin/apps" },
    { label: "AI Engine customers", value: customerCount ?? "—", hint: "API & white-label", icon: Building2, tint: "bg-violet-50 text-violet-700", href: "/admin/customers" },
  ];

  const actions = [
    { label: "Write a blog post", desc: "In Growth Engine; goes to the blog and LinkedIn", href: GROWTH_ENGINE_BLOG_URL, icon: PenSquare },
    { label: "Review leads", desc: "Contact & demo requests", href: "/admin/leads", icon: Inbox },
    { label: "Custom orders", desc: "Build requests and quotes", href: "/admin/custom-orders", icon: Layers },
    { label: "Add an app", desc: "New product page", href: "/admin/apps/new", icon: AppWindow },
  ];

  const card = "rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(10,26,51,0.05)]";
  const pill = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

  return (
    <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-3xl">{greeting()}</h1>
          <p className="mt-1 text-sm text-slate-500">Here is what is happening on flacronenterprises.com.</p>
        </div>
        <div className="flex gap-2">
          <a href="/rss.xml" target="_blank" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300">
            <Rss size={15} /> RSS feed
          </a>
          <Link href={GROWTH_ENGINE_BLOG_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl bg-[#FE4705] px-4 py-2 text-sm font-semibold text-[#0a1a33] shadow-[0_6px_16px_-6px_rgba(254,71,5,0.6)] transition-colors hover:bg-[#ff5c1a]">
            <Plus size={16} /> New post
          </Link>
        </div>
      </div>

      {seedMsg && <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{seedMsg}</div>}

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, hint, icon: Icon, tint, href }) => (
          <Link key={label} href={href} className={`${card} group p-4 sm:p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md`}>
            <div className="flex items-start justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tint}`}><Icon size={18} /></span>
              <ArrowRight size={16} className="text-slate-300 transition-colors group-hover:text-[#FE4705]" />
            </div>
            <p className="mt-3 font-display text-2xl sm:mt-4 sm:text-3xl font-semibold tracking-[-0.02em] text-slate-900">{value}</p>
            <p className="mt-0.5 text-sm font-medium text-slate-700">{label}</p>
            {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent posts */}
        <section className={`${card} lg:col-span-2`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Latest blog posts</h2>
            <Link href="/admin/blog" className="text-sm font-semibold text-[#c23a00] hover:underline">All posts</Link>
          </div>
          {posts === null ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : posts.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#c23a00]"><Newspaper size={20} /></span>
              <p className="mt-3 font-medium text-slate-900">No posts yet</p>
              <p className="mt-1 text-sm text-slate-500">Your first post appears on the blog and on LinkedIn.</p>
              <Link href={GROWTH_ENGINE_BLOG_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#c23a00] hover:underline">Write the first post <ArrowRight size={14} /></Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {posts.slice(0, 5).map((p) => {
                const s = postStatus(p);
                return (
                  <li key={p.slug}>
                    <Link href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element -- post cover (own or generated) */}
                      <img src={p.coverImage || `/blog/${p.slug}/cover.png`} alt="" className="hidden h-12 w-[92px] shrink-0 rounded-lg bg-[#001a3f] object-cover sm:block" loading="lazy" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{p.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{categoryLabel(p.category)} · {new Date(p.publishedAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`${pill} ${s.cls}`}>{s.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Quick actions */}
        <section className={card}>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Quick actions</h2>
          </div>
          <ul className="p-2">
            {actions.map(({ label, desc, href, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-slate-50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-orange-50 group-hover:text-[#c23a00]"><Icon size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{label}</span>
                    <span className="block text-xs text-slate-500">{desc}</span>
                  </span>
                  <ArrowRight size={15} className="text-slate-300 transition-colors group-hover:text-[#FE4705]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Apps */}
        <section className={`${card} lg:col-span-3`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Apps</h2>
            <Link href="/admin/apps" className="text-sm font-semibold text-[#c23a00] hover:underline">Manage apps</Link>
          </div>
          {loading ? (
            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : apps.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-slate-500">No apps in Firebase yet.</p>
              <button onClick={handleSeed} disabled={seeding} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60">
                <RefreshCw size={14} className={seeding ? "animate-spin" : ""} /> {seeding ? "Importing…" : "Import existing apps"}
              </button>
            </div>
          ) : (
            <ul className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-3">
              {apps.map((app) => {
                const s = APP_STATUS[app.status] ?? APP_STATUS.internal;
                return (
                  <li key={app.slug} className="flex items-center gap-3 bg-white px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">{app.name}</span>
                        <span className={`${pill} ${s.cls}`}>{s.label}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{app.tagline}</p>
                    </div>
                    <Link href={`/apps/${app.slug}`} target="_blank" aria-label={`View ${app.name}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><ExternalLink size={14} /></Link>
                    <Link href={`/admin/apps/${app.slug}`} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200">Edit</Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
