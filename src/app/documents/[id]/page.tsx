import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import DocumentEditor from "@/components/editor/DocumentEditor";


export default async function DocumentPage({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  const supabase = await createSupabaseServerClient();
  const {data:{user}} = await supabase.auth.getUser();
  if (!user) notFound();
  const {data:document} = await supabase.from("documents").select("*").eq("id",id).single();
  if (!document) notFound();
  const {data:share} = await supabase.from("document_shares").select("permission").eq("document_id",id).eq("shared_with_user_id",user.id).maybeSingle();
  const permission = document.owner_id === user.id ? "owner" : share?.permission ?? null;
  if (!permission) notFound();
  return <DocumentEditor initial={document as never} permission={permission as "owner"|"editor"|"viewer"} />;
}
