import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sharePatchSchema } from "@/lib/validations";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; shareId: string }> }) {
  const { id, shareId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = sharePatchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid permission" }, { status: 400 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document || document.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { data, error } = await supabase
    .from("document_shares")
    .update({ permission: parsed.data.permission })
    .eq("id", shareId)
    .eq("document_id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: "Share not found" }, { status: 404 });
  return NextResponse.json({ share: data });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; shareId: string }> }) {
  const { id, shareId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document || document.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { error } = await supabase.from("document_shares").delete().eq("id", shareId).eq("document_id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
