"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Trash2, X } from "lucide-react";
import type { DocumentShare } from "@/lib/types";

export default function ShareDialog({documentId,onClose}:{documentId:string;onClose:()=>void}) {
  const [email,setEmail] = useState("");
  const [permission,setPermission] = useState<"viewer"|"editor">("viewer");
  const [shares,setShares] = useState<DocumentShare[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/documents/${documentId}/share`);
        const body = await response.json();
        if (cancelled) return;
        if (response.ok) setShares(body.shares ?? []);
        else setError(body.error || "Could not load sharing settings");
      } catch {
        if (!cancelled) setError("Could not load sharing settings. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [documentId]);

  async function share(event:React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch(`/api/documents/${documentId}/share`, {
        method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify({email,permission}),
      });
      const body = await response.json();
      if (!response.ok) { setError(body.error || "Could not share"); return; }
      setEmail("");
      setShares((current)=>[...current,body.share]);
    } catch {
      setError("Could not share this document. Check your connection and try again.");
    }
  }

  async function update(id:string,value:"viewer"|"editor") {
    setError("");
    try {
      const response = await fetch(`/api/documents/${documentId}/share/${id}`, {
        method:"PATCH",headers:{ "Content-Type":"application/json" },body:JSON.stringify({permission:value}),
      });
      if (response.ok) setShares((current)=>current.map((share)=>share.id===id?{...share,permission:value}:share));
      else setError((await response.json()).error || "Could not update permission");
    } catch {
      setError("Could not update permission. Check your connection and try again.");
    }
  }

  async function revoke(id:string) {
    setError("");
    try {
      const response = await fetch(`/api/documents/${documentId}/share/${id}`, {method:"DELETE"});
      if (response.ok) setShares((current)=>current.filter((share)=>share.id!==id));
      else setError((await response.json()).error || "Could not revoke access");
    } catch {
      setError("Could not revoke access. Check your connection and try again.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 px-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-[520px] rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-zinc-100 px-5 py-4"><h2 className="font-bold">Share document</h2><button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100"><X size={18}/></button></header>
        <div className="p-5">
          {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <form onSubmit={share} className="flex gap-2">
            <input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="teammate@example.com" className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 text-sm outline-none focus:border-indigo-400"/>
            <select value={permission} onChange={(e)=>setPermission(e.target.value as "viewer"|"editor")} className="h-10 rounded-lg border border-zinc-300 px-2 text-sm"><option value="viewer">Viewer</option><option value="editor">Editor</option></select>
            <button className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white">Share</button>
          </form>
          <div className="mt-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-400">People with access</h3>
            {loading ? <div className="py-5 text-center"><LoaderCircle className="mx-auto animate-spin text-indigo-500" size={20}/></div> : shares.length ? <div className="space-y-2">{shares.map((share)=><div key={share.id} className="flex items-center gap-3 rounded-lg border border-zinc-100 px-3 py-2"><div className="grid h-8 w-8 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">{share.profile?.email?.[0]?.toUpperCase() || "U"}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{share.profile?.full_name || share.profile?.email || "User"}</p>{share.profile?.email && <p className="truncate text-xs text-zinc-400">{share.profile.email}</p>}</div><select value={share.permission} onChange={(e)=>update(share.id,e.target.value as "viewer"|"editor")} className="h-8 rounded-md border border-zinc-200 px-2 text-xs"><option value="viewer">Viewer</option><option value="editor">Editor</option></select><button onClick={()=>revoke(share.id)} title="Remove access" className="grid h-8 w-8 place-items-center rounded-md text-zinc-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15}/></button></div>)}</div> : <p className="py-5 text-center text-sm text-zinc-500">This document has not been shared yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
