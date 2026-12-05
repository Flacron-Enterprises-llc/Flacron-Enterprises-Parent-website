import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { getPublishedPosts } from "@/lib/blog-data";

/**
 * Read-only: the posts live on the site right now (for the admin dashboard). Writing happens in the Flacron
 * Growth Engine (Social Studio → Blog, Flacron Enterprises); see src/lib/blog-data.ts.
 */
export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getPublishedPosts());
}
