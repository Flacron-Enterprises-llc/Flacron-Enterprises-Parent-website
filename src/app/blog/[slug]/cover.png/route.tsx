import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import { categoryLabel, formatCoverDate } from "@/lib/blog";
import { getPublishedPost } from "@/lib/blog-data";

/**
 * Auto-generated 1200×630 cover for posts without their own cover image: Flacron branding, the category and
 * the title. Used on blog cards, as og:image (LinkedIn/WhatsApp link previews) and as the RSS enclosure, so
 * every LinkedIn post made from the feed gets a picture with its own headline.
 */

export const revalidate = 3600;

// Shipped next to this route: brand fonts (OFL; Space Grotesk headings, Inter small text) and the official
// Flacron FE mark (dark-background variant, a copy of public/brand/fe-mark-dark-128.png).
const assets = Promise.all([
  readFile(new URL("./SpaceGrotesk-Bold.ttf", import.meta.url)),
  readFile(new URL("./Inter-Medium.ttf", import.meta.url)),
  readFile(new URL("./fe-mark-dark.png", import.meta.url)),
]);

const NAVY = "#001a3f";
const NAVY_DEEP = "#000f26";
const ORANGE = "#fe4705";

function titleSize(title: string): number {
  if (title.length <= 40) return 76;
  if (title.length <= 70) return 64;
  if (title.length <= 100) return 54;
  return 46;
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return new Response("Not found", { status: 404 });

  const [display, body, mark] = await assets;
  const markSrc = `data:image/png;base64,${mark.toString("base64")}`;
  const title = post.title.length > 130 ? `${post.title.slice(0, 127).trimEnd()}…` : post.title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_DEEP} 100%)`,
          color: "white",
          position: "relative",
          fontFamily: "Inter",
        }}
      >
        {/* Grid lines + orange glow, matching the site's navy bands */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -220,
            right: -160,
            width: 620,
            height: 620,
            borderRadius: 9999,
            display: "flex",
            background: "radial-gradient(circle, rgba(254,71,5,0.55) 0%, rgba(254,71,5,0) 70%)",
          }}
        />

        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- satori renders plain <img> only */}
          <img src={markSrc} width={58} height={63} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 32, fontFamily: "Space Grotesk", letterSpacing: 0.5 }}>FLACRON</div>
            <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 7, color: ORANGE }}>ENTERPRISES</div>
          </div>
        </div>

        {/* Category + title */}
        <div style={{ display: "flex", flexDirection: "column", gap: 26, maxWidth: 1000 }}>
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                padding: "10px 22px",
                borderRadius: 9999,
                background: "rgba(254,71,5,0.16)",
                border: "1px solid rgba(254,71,5,0.55)",
                color: "#ff9b6e",
                fontSize: 24,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: 2,
              }}
            >
              {categoryLabel(post.category)}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: titleSize(title), fontFamily: "Space Grotesk", lineHeight: 1.08, letterSpacing: -2 }}>
            {title}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, color: "#b9c6dc" }}>
          <div style={{ display: "flex" }}>flacronenterprises.com/blog</div>
          <div style={{ display: "flex" }}>{formatCoverDate(post.publishedAt)}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Space Grotesk", data: display, weight: 700, style: "normal" },
        { name: "Inter", data: body, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    }
  );
}
