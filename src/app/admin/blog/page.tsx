"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, PenSquare, Rss } from "lucide-react";
import { categoryLabel, postImage, type BlogPost } from "@/lib/blog";
import { GROWTH_ENGINE_BLOG_URL } from "@/lib/growth-engine";

/**
 * Blog posts are written in the Flacron Growth Engine now (where social posting and the rest of marketing live).
 * This page only shows what is live on the site and links there.
 */
export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/blog")
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Could not load posts");
        setPosts(data);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-slate-900">Blog</h1>
          <p className="mt-1 text-sm text-slate-500">Posts live on flacronenterprises.com/blog and in the RSS feed that posts to LinkedIn.</p>
        </div>
        <div className="flex gap-2">
          <a href="/rss.xml" target="_blank" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-slate-300">
            <Rss size={15} /> RSS feed
          </a>
          <a
            href={GROWTH_ENGINE_BLOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl bg-[#FE4705] px-4 py-2 text-sm font-semibold text-[#0a1a33] shadow-[0_6px_16px_-6px_rgba(254,71,5,0.6)] hover:bg-[#ff5c1a]"
          >
            <PenSquare size={15} /> Write in Growth Engine
          </a>
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
        Blog posts are written, scheduled and published in the <strong>Flacron Growth Engine</strong> under{" "}
        <em>Social Studio → Blog (Flacron Enterprises)</em>, next to social posting and email. A published post appears here, on the
        website and in the RSS feed within about a minute.
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Live on the website</h2>
        </div>
        {error ? (
          <p className="px-5 py-10 text-center text-sm text-red-600">{error}</p>
        ) : posts === null ? (
          <div className="flex justify-center py-12"><Loader2 size={22} className="animate-spin text-slate-400" /></div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {posts.map((p) => (
              <li key={p.slug} className="flex items-center gap-4 px-5 py-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- post cover (own or generated) */}
                <img src={postImage(p)} alt="" className="hidden h-12 w-[92px] shrink-0 rounded-lg bg-[#001a3f] object-cover sm:block" loading="lazy" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {categoryLabel(p.category)} · {new Date(p.publishedAt).toLocaleDateString()}
                    {p.excludeFromFeed && " · Not in RSS"}
                  </p>
                </div>
                <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" title="View on website" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <ExternalLink size={15} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
