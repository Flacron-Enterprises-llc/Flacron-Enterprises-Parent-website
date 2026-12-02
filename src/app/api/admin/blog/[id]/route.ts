import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/firebase-server";
import { isAdminRequest } from "@/lib/admin-auth";
import { BLOG_COLLECTION } from "@/lib/blog";
import { newGuid, parsePost, revalidateBlog } from "@/lib/blog-admin";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const doc = await getDb().collection(BLOG_COLLECTION).doc(id).get();
  if (!doc.exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...doc.data(), slug: doc.id });
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const post = parsePost(await request.json().catch(() => null));
  if (typeof post === "string") return NextResponse.json({ error: post }, { status: 400 });

  const col = getDb().collection(BLOG_COLLECTION);
  const existing = await col.doc(id).get();
  if (!existing.exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // The RSS guid never changes, so editing (even renaming the slug) never re-posts the article to LinkedIn.
  const guid = (existing.get("guid") as string | undefined) || newGuid(id);
  const saved = { ...post, guid };

  if (post.slug !== id) {
    // Renamed slug: the doc id is the slug, so move it (old links break; the guid stays the same).
    if ((await col.doc(post.slug).get()).exists) {
      return NextResponse.json({ error: `A post with the slug "${post.slug}" already exists` }, { status: 409 });
    }
    await col.doc(post.slug).set(saved);
    await col.doc(id).delete();
    revalidateBlog(id);
  } else {
    await col.doc(id).set(saved);
  }
  revalidateBlog(post.slug);
  return NextResponse.json({ ok: true, slug: post.slug });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await getDb().collection(BLOG_COLLECTION).doc(id).delete();
  revalidateBlog(id);
  return NextResponse.json({ ok: true });
}
