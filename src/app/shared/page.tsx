import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";


export default async function SharedPage() {
  const supabase = await createSupabaseServerClient();
  const { data:{user} } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const {data,error} = await supabase.from("document_shares").select("permission, document:documents(*, owner:profiles!documents_owner_id_fkey(full_name,email))").eq("shared_with_user_id", user.id);
  if (error) console.error("Could not load shared documents:", error);
  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <a href="/dashboard" className="text-sm font-semibold text-indigo-600">← Back to dashboard</a>
      <h1 className="mt-5 text-2xl font-bold">Shared with Me</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {!error && (data ?? []).map((row)=>{ const doc = row.document as unknown as {id:string;title:string;updated_at:string;owner:{full_name:string|null;email:string}|null}|null; return doc ? <a key={doc.id} href={`/documents/${doc.id}`} className="rounded-xl border border-zinc-200 bg-white p-5"><h2 className="font-semibold">{doc.title}</h2><p className="mt-2 text-xs text-zinc-500">Owner: {doc.owner?.full_name || doc.owner?.email || "Unknown"} · {row.permission === "editor"?"Can edit":"Can view"} · {new Date(doc.updated_at).toLocaleDateString()}</p></a>:null; })}
      </div>
      {error ? <p role="alert" className="mt-8 rounded-xl border border-red-200 bg-red-50 py-4 text-center text-sm text-red-700">Could not load shared documents. Please refresh and try again.</p> : !data?.length && <p className="mt-8 rounded-xl border border-dashed border-zinc-300 py-12 text-center text-sm text-zinc-500">No documents have been shared with you.</p>}
    </main>
  );
}
