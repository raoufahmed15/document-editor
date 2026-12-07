"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, LoaderCircle } from "lucide-react";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";

export default function LoginForm({initialError}:{initialError?:string}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const [loading, setLoading] = useState(false);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured yet. Add your project URL and publishable key to .env.local, then restart the app.");
      return;
    }
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) { setError(signInError.message); return; }
    const requestedNext = new URLSearchParams(window.location.search).get("next");
    const next = requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";
    router.push(next);
    router.refresh();
  }

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <form onSubmit={signIn} className="w-full max-w-[420px] rounded-2xl border border-zinc-200 bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,.08)]">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><FileText size={21}/></div>
          <div><h1 className="text-xl font-bold">Welcome back</h1><p className="text-sm text-zinc-500">Sign in to DocSpace</p></div>
        </div>
        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <label className="block text-sm font-medium">Email<input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-zinc-300 px-3 outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"/></label>
        <label className="mt-4 block text-sm font-medium">Password<input type="password" required minLength={6} value={password} onChange={(e)=>setPassword(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-zinc-300 px-3 outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"/></label>
        <button disabled={loading} className="mt-6 h-11 w-full rounded-lg bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{loading ? <LoaderCircle className="mx-auto animate-spin" size={19}/> : "Sign in"}</button>
        <p className="mt-5 text-center text-sm text-zinc-500">New to DocSpace? <Link className="font-semibold text-indigo-600" href="/signup">Create an account</Link></p>
      </form>
    </main>
  );
}
