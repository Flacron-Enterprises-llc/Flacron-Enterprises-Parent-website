"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  AppWindow,
  Navigation,
  LogOut,
  Database,
  Menu,
  X,
  Inbox,
  Building2,
  Layers,
  FileText,
  Zap,
  Newspaper,
  ExternalLink,
} from "lucide-react";

const navGroups = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    items: [
      { label: "Blog", href: "/admin/blog", icon: Newspaper },
      { label: "Apps", href: "/admin/apps", icon: AppWindow },
      { label: "Navigation & CTAs", href: "/admin/navigation", icon: Navigation },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "Leads", href: "/admin/leads", icon: Inbox },
      { label: "Custom Orders", href: "/admin/custom-orders", icon: Layers },
      { label: "Invoices", href: "/admin/invoices", icon: FileText },
    ],
  },
  {
    label: "AI Engine",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Building2 },
      { label: "API Engine", href: "/admin/api-engine", icon: Zap },
    ],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Full-screen admin shell, drawn over the public site chrome (header, footer, widgets) so none of it shows here.
 * The login page uses the same full-screen container without the sidebar.
 */
const shellStyle: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 9999 };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (pathname === "/admin/login") {
    return (
      <div data-theme="light" className="app-shell overflow-y-auto bg-slate-50" style={shellStyle}>
        {children}
      </div>
    );
  }

  const current = allItems.filter((i) => isActive(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0];

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
  }

  async function handleSeed() {
    if (!confirm("Import the built-in app list into Firebase? Existing apps with the same slug are overwritten.")) return;
    await fetch("/api/admin/seed", { method: "POST" });
    window.location.reload();
  }

  const sidebarContent = (
    <>
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny local image */}
          <img src="/brand/fe-mark-dark-128.png" alt="" width={28} height={31} className="h-[31px] w-auto" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[15px] font-bold tracking-[0.04em] text-white">FLACRON</span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#ff8a55]">Admin</span>
          </span>
        </Link>
        <button className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 pt-2">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = current?.href === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setSidebarOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {active && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-[#FE4705]" />}
                      <Icon size={17} className={active ? "text-[#ff8a55]" : "text-slate-500 group-hover:text-slate-300"} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-0.5 border-t border-white/10 p-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ExternalLink size={16} /> View website
        </a>
        <button
          onClick={handleSeed}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Database size={16} /> Import apps
        </button>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </>
  );

  return (
    <div data-theme="light" className="app-shell flex overflow-hidden bg-slate-50 font-sans text-slate-900" style={shellStyle}>
      {/* Mobile backdrop */}
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar: always visible on desktop, a drawer on mobile */}
      <aside
        className={`app-sidebar fixed inset-y-0 left-0 z-50 flex h-full w-64 shrink-0 flex-col bg-[#001a3f] transition-transform duration-200 ease-out lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="app-mobile-topbar flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-400">Flacron Admin</p>
            <p className="truncate text-sm font-semibold text-slate-900">{current?.label ?? "Dashboard"}</p>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 sm:flex"
          >
            View website <ExternalLink size={13} />
          </a>
        </header>

        <main className="app-main flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
