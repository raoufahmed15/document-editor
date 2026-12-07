"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, LoaderCircle } from "lucide-react";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured yet. Add your project URL and publishable key to .env.local, then restart the app.");
      return;
    }
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (signUpError) { setError(signUpError.message); return; }
    if (!data.session) {
      setNotice("Account created. Check your email to confirm your account, then sign in.");
      return;
    }
    setNotice("Account created. Check your email if confirmation is required.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-[420px] rounded-2xl border border-zinc-200 bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,.08)]">
        <div className="mb-8 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><FileText size={21}/></div><div><h1 className="text-xl font-bold">Create your account</h1><p className="text-sm text-zinc-500">Start your DocSpace workspace</p></div></div>
        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</div>}
        <label className="block text-sm font-medium">Full name<input required value={fullName} onChange={(e)=>setFullName(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-zinc-300 px-3 outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"/></label>
        <label className="mt-4 block text-sm font-medium">Email<input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-zinc-300 px-3 outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"/></label>
        <label className="mt-4 block text-sm font-medium">Password<input type="password" required minLength={6} value={password} onChange={(e)=>setPassword(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-zinc-300 px-3 outline-none focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"/></label>
        <button disabled={loading} className="mt-6 h-11 w-full rounded-lg bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{loading ? <LoaderCircle className="mx-auto animate-spin" size={19}/> : "Create account"}</button>
        <p className="mt-5 text-center text-sm text-zinc-500">Already have an account? <Link className="font-semibold text-indigo-600" href="/login">Sign in</Link></p>
      </form>
    </main>
  );
}
