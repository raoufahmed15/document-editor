"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, FolderOpen, LayoutDashboard, LogOut, Plus, Search, Upload, Users } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DocumentRecord } from "@/lib/types";

type Props = {
  owned: DocumentRecord[];
  shared: Array<DocumentRecord & { share_permission: "viewer"|"editor" }>;
  loadError?: string;
};

export default function DashboardClient({ owned, shared, loadError }: Props) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function createDocument() {
    setLoading(true);
    const response = await fetch("/api/documents", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ title:"Untitled Document" }) });
    const body = await response.json();
    setLoading(false);
    if (!response.ok) { setNotice(body.error || "Could not create document"); return; }
    router.push(`/documents/${body.document.id}`);
  }

  async function importFile(file: File) {
    setLoading(true);
    setNotice("");
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/import", { method:"POST", body:form });
    const body = await response.json();
    setLoading(false);
    if (!response.ok) { setNotice(body.error || "Import failed"); return; }
    router.push(`/documents/${body.document.id}`);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const filteredOwned = owned.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));
  const filteredShared = shared.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-r border-zinc-200 bg-white px-4 py-5 md:min-h-screen">
        <div className="mb-8 flex items-center gap-2 px-2 text-lg font-bold"><div className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white"><FileText size={18}/></div>DocSpace</div>
        <nav className="space-y-1 text-sm font-medium">
          <button onClick={()=>router.push("/dashboard")} className="flex h-10 w-full items-center gap-3 rounded-lg bg-indigo-50 px-3 text-indigo-700"><LayoutDashboard size={17}/>Dashboard</button>
          <button onClick={()=>setQuery("")} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-zinc-600 hover:bg-zinc-50"><FolderOpen size={17}/>My Documents</button>
          <button onClick={()=>router.push("/shared")} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-zinc-600 hover:bg-zinc-50"><Users size={17}/>Shared with Me</button>
        </nav>
        <button onClick={logout} className="mt-8 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50"><LogOut size={17}/>Sign out</button>
      </aside>
      <section className="min-w-0 px-5 py-7 md:px-10">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-sm text-zinc-500">Your workspace</p><h1 className="mt-1 text-2xl font-bold">Good to see you</h1></div>
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept=".txt,.md,text/plain,text/markdown" className="hidden" onChange={(e)=>e.target.files?.[0] && importFile(e.target.files[0])}/>
            <button onClick={()=>fileRef.current?.click()} disabled={loading} className="h-10 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold hover:bg-zinc-50"><Upload className="mr-2 inline" size={16}/>Import</button>
            <button onClick={createDocument} disabled={loading} className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"><Plus className="mr-2 inline" size={16}/>New document</button>
          </div>
        </header>
        {notice && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{notice}</div>}
        <div className="relative mb-8 max-w-lg"><Search className="absolute left-3 top-2.5 text-zinc-400" size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search documents" className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"/></div>

        {loadError ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>
        ) : <>
          <h2 className="mb-3 text-sm font-bold text-zinc-700">My Documents</h2>
          {filteredOwned.length ? <div className="mb-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredOwned.map((doc)=><DocumentCard key={doc.id} doc={doc} owned onOpen={()=>router.push(`/documents/${doc.id}`)}/>)}</div> : <EmptyState title="No documents yet" description="Create a document or import a TXT or Markdown file." action={createDocument}/>}

          <h2 className="mb-3 text-sm font-bold text-zinc-700">Shared with Me</h2>
          {filteredShared.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredShared.map((doc)=><DocumentCard key={doc.id} doc={doc} permission={doc.share_permission} onOpen={()=>router.push(`/documents/${doc.id}`)}/>)}</div> : <EmptyState title="Nothing shared with you" description="Documents shared by teammates will appear here." compact/>}
        </>}
      </section>
    </main>
  );
}

function DocumentCard({doc,owned=false,permission,onOpen}:{doc:DocumentRecord;owned?:boolean;permission?:string;onOpen:()=>void}) {
  const ownerLabel = doc.owner?.full_name || doc.owner?.email || "Document owner";
  return (
    <button onClick={onOpen} className="rounded-xl border border-zinc-200 bg-white p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,.03)] transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div className="mb-5 grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><FileText size={18}/></div>
      <h3 className="truncate font-semibold">{doc.title}</h3>
      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500"><span>{owned ? "Owner" : permission === "editor" ? "Can edit" : "Can view"}</span><time dateTime={doc.updated_at}>{new Intl.DateTimeFormat("en-US", { month:"short", day:"numeric", year:"numeric", timeZone:"UTC" }).format(new Date(doc.updated_at))}</time></div>
      {!owned && <p className="mt-2 truncate text-xs text-zinc-500">Owner: {ownerLabel}</p>}
    </button>
  );
}

function EmptyState({title,description,action,compact=false}:{title:string;description:string;action?:()=>void;compact?:boolean}) {
  return <div className={`${compact?"mb-0":"mb-10"} grid min-h-32 place-items-center rounded-xl border border-dashed border-zinc-300 bg-white/60 text-center`}><div className="py-5"><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm text-zinc-500">{description}</p>{action && <button onClick={action} className="mt-3 text-sm font-semibold text-indigo-600">Create your first document</button>}</div></div>;
}
