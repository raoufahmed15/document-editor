import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { shareCreateSchema } from "@/lib/validations";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (document.owner_id !== user.id) return NextResponse.json({ error: "Only the owner can manage sharing" }, { status: 403 });
  const { data, error } = await supabase
    .from("document_shares")
    .select("*, profile:profiles!document_shares_shared_with_user_id_fkey(id,email,full_name)")
    .eq("document_id", id)
    .order("created_at");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ shares: data ?? [] });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = shareCreateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid sharing request", details: parsed.error.flatten() }, { status: 400 });
  const { data: document } = await supabase.from("documents").select("owner_id").eq("id", id).single();
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (document.owner_id !== user.id) return NextResponse.json({ error: "Only the owner can manage sharing" }, { status: 403 });

  const { data: recipientId, error: lookupError } = await supabase.rpc(
    "lookup_share_recipient",
    { document_uuid: id, recipient_email: parsed.data.email },
  );
  if (lookupError) {
    if (lookupError.code === "PGRST202" || lookupError.code === "42883") {
      return NextResponse.json(
        { error: "Sharing setup is incomplete. Apply the latest Supabase migration and try again." },
        { status: 503 },
      );
    }
    console.error("Share recipient lookup failed:", lookupError);
    return NextResponse.json({ error: "Could not look up the recipient" }, { status: 500 });
  }
  if (!recipientId) return NextResponse.json({ error: "No DocSpace account exists for that email" }, { status: 404 });
  if (recipientId === user.id) return NextResponse.json({ error: "You cannot share a document with yourself" }, { status: 400 });
  const { data, error } = await supabase
    .from("document_shares")
    .upsert({
      document_id: id,
      shared_with_user_id: recipientId,
      permission: parsed.data.permission,
    }, { onConflict: "document_id,shared_with_user_id" })
    .select("*, profile:profiles!document_shares_shared_with_user_id_fkey(id,email,full_name)")
    .single();
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "This user already has access" }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ share: data }, { status: 201 });
}
