import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { documentPatchSchema } from "@/lib/validations";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, owner:profiles!documents_owner_id_fkey(id,email,full_name)")
    .eq("id", id)
    .single();
  if (error) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  const { data: share } = await supabase
    .from("document_shares")
    .select("permission")
    .eq("document_id", id)
    .eq("shared_with_user_id", user.id)
    .maybeSingle();
  const permission = document.owner_id === user.id ? "owner" : share?.permission ?? null;
  if (!permission) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ document, permission });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = documentPatchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid document", details: parsed.error.flatten() }, { status: 400 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  const { data: share } = await supabase
    .from("document_shares")
    .select("permission")
    .eq("document_id", id)
    .eq("shared_with_user_id", user.id)
    .maybeSingle();
  const permission = document.owner_id === user.id ? "owner" : share?.permission ?? null;
  if (!permission) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (parsed.data.title !== undefined && permission !== "owner") {
    return NextResponse.json({ error: "Only the owner can rename this document" }, { status: 403 });
  }
  if (parsed.data.content !== undefined && permission === "viewer") {
    return NextResponse.json({ error: "You have view-only access" }, { status: 403 });
  }
  const updates: Record<string, unknown> = { ...parsed.data, updated_at: new Date().toISOString() };
  const { data, error } = await supabase.from("documents").update(updates).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ document: data });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (document.owner_id !== user.id) return NextResponse.json({ error: "Only the owner can delete this document" }, { status: 403 });
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
