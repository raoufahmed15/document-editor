import { createSupabaseServerClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/DashboardClient";
import type { DocumentRecord } from "@/lib/types";


export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [ownedResult, sharesResult] = await Promise.all([
    supabase.from("documents").select("*, owner:profiles!documents_owner_id_fkey(id,email,full_name)").eq("owner_id", user.id).order("updated_at",{ascending:false}),
    supabase.from("document_shares").select("permission, document:documents(*, owner:profiles!documents_owner_id_fkey(id,email,full_name))").eq("shared_with_user_id", user.id),
  ]);
  if (ownedResult.error) console.error("Could not load owned documents:", ownedResult.error);
  if (sharesResult.error) console.error("Could not load shared documents:", sharesResult.error);
  const loadError = ownedResult.error || sharesResult.error
    ? "Could not load documents. Please refresh and try again."
    : undefined;
  const shared = (sharesResult.data ?? []).flatMap((row) => {
    const document = row.document as unknown as Record<string, unknown> | null;
    if (!document) return [];
    return [{ ...document, share_permission: row.permission as "viewer"|"editor" }] as Array<DocumentRecord & {share_permission:"viewer"|"editor"}>;
  });
  return <DashboardClient owned={ownedResult.data ?? []} shared={shared} loadError={loadError}/>;
}
