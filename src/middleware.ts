import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "@/lib/admin-auth";
import { CUSTOMER_COOKIE, verifySessionToken } from "@/lib/customer-auth";
import { getCustomerById } from "@/lib/customers-data";
import { isGonePath } from "@/lib/redirect-rules";

// Node runtime (not Edge) so this can read Firestore to enforce the payment gate.
export const runtime = "nodejs";

const BILLING_PATH = "/dashboard/billing";

const GONE_HTML =
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">' +
  "<title>410 Gone | Flacron Enterprises</title></head><body>" +
  '<h1>This page is gone</h1><p>It belonged to the old website and has been removed for good.</p>' +
  '<p><a href="/">Go to the Flacron Enterprises homepage</a></p></body></html>';

/** Old WordPress-only URLs (feeds, author/category/tag/date archives, wp-* files) have no replacement here. */
function gone(): NextResponse {
  return new NextResponse(GONE_HTML, {
    status: 410,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isGonePath(pathname)) return gone();

  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(ADMIN_COOKIE)?.value;
    if (!token || !(await verifyToken(token))) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  const token = request.cookies.get(CUSTOMER_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) {
    return NextResponse.redirect(new URL("/dashboard/login", request.url));
  }

  // Payment gate — no active billing status means no access beyond the billing page itself.
  if (pathname !== BILLING_PATH) {
    const customer = await getCustomerById(session.customerId);
    if (!customer || customer.billingStatus !== "active") {
      return NextResponse.redirect(new URL(BILLING_PATH, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Old WordPress paths, answered 410 above. Keep in step with GONE_PATH_PATTERN in src/lib/redirect-rules.ts.
    "/feed/:path*",
    "/comments/feed/:path*",
    "/xmlrpc.php",
    "/author/:path*",
    "/wp-admin/:path*",
    "/wp-content/:path*",
    "/wp-includes/:path*",
    "/wp-json/:path*",
    "/category/:path*",
    "/tag/:path*",
    "/:year(\\d{4})/:month(\\d{2})/:path*",
    "/admin",
    "/admin/((?!login$).*)",
    "/dashboard",
    "/dashboard/((?!login$).*)",
  ],
};
