"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, Bold, Heading1, Heading2, Heading3,
  Italic, List, ListOrdered, Redo2, Share2, Trash2, Underline as UnderlineIcon, Undo2,
} from "lucide-react";
import ShareDialog from "@/components/sharing/ShareDialog";
import { SaveQueue } from "@/features/documents/saveQueue";

type Initial = { id:string; title:string; content:Record<string,unknown>; owner_id:string };
type SavePayload = { title?:string; content?:Record<string,unknown>; contentRevision?:number };

export default function DocumentEditor({initial,permission}:{initial:Initial;permission:"owner"|"editor"|"viewer"}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [saveStatus, setSaveStatus] = useState<"Saved"|"Saving…"|"Error">("Saved");
  const [shareOpen, setShareOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const contentRevision = useRef(0);
  const submittedContentRevision = useRef(0);
  const persistedContentRevision = useRef(0);
  const contentDirty = useRef(false);
  const mounted = useRef(false);
  const editable = permission !== "viewer";

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({ link: false, underline: false }),
      Underline,
      TextAlign.configure({ types:["heading","paragraph"] }),
      Placeholder.configure({ placeholder:"Start writing…" }),
      Link.configure({ openOnClick:false, HTMLAttributes:{ rel:"noopener noreferrer" } }),
    ],
    content: initial.content,
  });

  const saveQueue = useMemo(() => new SaveQueue<SavePayload>(async (payload) => {
    const body = JSON.stringify({ title: payload.title, content: payload.content });
    const response = await fetch(`/api/documents/${initial.id}`, {
      method:"PATCH",
      headers:{ "Content-Type":"application/json" },
      body,
      keepalive: body.length <= 60 * 1024,
    });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || "Save failed");
    }
  }), [initial.id]);

  const save = useCallback(async (payload:SavePayload) => {
    if (payload.contentRevision !== undefined) {
      submittedContentRevision.current = Math.max(
        submittedContentRevision.current,
        payload.contentRevision,
      );
    }
    if (mounted.current) setSaveStatus("Saving…");
    try {
      await saveQueue.enqueue(payload);
      if (payload.contentRevision !== undefined) {
        persistedContentRevision.current = Math.max(
          persistedContentRevision.current,
          payload.contentRevision,
        );
      }
      if (persistedContentRevision.current >= contentRevision.current) {
        contentDirty.current = false;
      }
      if (mounted.current && !contentDirty.current) setSaveStatus("Saved");
      return true;
    } catch {
      if (mounted.current) setSaveStatus("Error");
      return false;
    }
  }, [saveQueue]);

  const flushContent = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (
      editor &&
      contentDirty.current &&
      contentRevision.current > submittedContentRevision.current
    ) {
      const revision = contentRevision.current;
      return save({
        content: editor.getJSON() as Record<string,unknown>,
        contentRevision: revision,
      });
    }
    try {
      await saveQueue.flush();
      persistedContentRevision.current = Math.max(
        persistedContentRevision.current,
        submittedContentRevision.current,
      );
      if (persistedContentRevision.current >= contentRevision.current) {
        contentDirty.current = false;
      }
      if (mounted.current && !contentDirty.current) setSaveStatus("Saved");
      return !contentDirty.current;
    } catch {
      if (mounted.current) setSaveStatus("Error");
      return false;
    }
  }, [editor, save, saveQueue]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!editor) return;
    const onUpdate = () => {
      contentDirty.current = true;
      const revision = ++contentRevision.current;
      const content = editor.getJSON() as Record<string,unknown>;
      if (timer.current) clearTimeout(timer.current);
      setSaveStatus("Saving…");
      timer.current = setTimeout(() => {
        timer.current = null;
        void save({ content, contentRevision: revision });
      }, 700);
    };
    const onBlur = () => { void flushContent(); };
    editor.on("update", onUpdate);
    editor.on("blur", onBlur);
    return () => {
      editor.off("update", onUpdate);
      editor.off("blur", onBlur);
    };
  }, [editor, flushContent, save]);

  useEffect(() => {
    const onPageHide = () => { void flushContent(); };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [flushContent]);

  async function rename(value:string) {
    setTitle(value);
  }

  async function deleteDocument() {
    if (!await flushContent()) return;
    if (!confirm("Delete this document? This cannot be undone.")) return;
    const response = await fetch(`/api/documents/${initial.id}`, { method:"DELETE" });
    if (response.ok) router.push("/dashboard");
  }

  function toolbarButton(active:boolean, label:string, action:()=>void, icon:React.ReactNode) {
    return <button type="button" title={label} aria-label={label} onClick={action} className={`grid h-8 w-8 place-items-center rounded-md ${active?"bg-indigo-100 text-indigo-700":"text-zinc-600 hover:bg-zinc-100"}`}>{icon}</button>;
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb]">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white px-3 sm:px-5">
        <button onClick={async()=>{if(await flushContent()) router.push("/dashboard");}} title="Back" className="grid h-9 w-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100"><ArrowLeft size={18}/></button>
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white"><span className="text-sm font-bold">D</span></div>
        <div className="min-w-0 flex-1">
          <input
            aria-label="Document title"
            value={title}
            readOnly={permission !== "owner"}
            onChange={(e)=>rename(e.target.value)}
            onBlur={()=>void save({title})}
            className="w-full max-w-lg border-0 bg-transparent text-sm font-semibold outline-none"
          />
          <div className={`text-xs ${saveStatus==="Error"?"text-red-600":saveStatus==="Saving…"?"text-indigo-600":"text-zinc-400"}`}>{saveStatus}</div>
        </div>
        {permission === "owner" && <button onClick={()=>setShareOpen(true)} className="flex h-9 items-center rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700"><Share2 className="mr-2" size={16}/>Share</button>}
        {permission === "owner" && <div className="relative"><button onClick={()=>setMenuOpen(!menuOpen)} className="grid h-9 w-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100">•••</button>{menuOpen && <button onClick={deleteDocument} className="absolute right-0 top-11 flex w-44 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-red-600 shadow-lg"><Trash2 size={16}/>Delete document</button>}</div>}
      </header>

      {editor && <div className="sticky top-16 z-10 flex min-h-12 items-center justify-center border-b border-zinc-200 bg-white px-2">
        <div className="flex max-w-full items-center gap-0.5 overflow-x-auto py-2">
          {toolbarButton(editor.isActive("bold"),"Bold",()=>editor.chain().focus().toggleBold().run(),<Bold size={16}/>)}
          {toolbarButton(editor.isActive("italic"),"Italic",()=>editor.chain().focus().toggleItalic().run(),<Italic size={16}/>)}
          {toolbarButton(editor.isActive("underline"),"Underline",()=>editor.chain().focus().toggleUnderline().run(),<UnderlineIcon size={16}/>)}
          <span className="mx-1 h-5 w-px bg-zinc-200"/>
          {toolbarButton(editor.isActive("heading",{level:1}),"Heading 1",()=>editor.chain().focus().toggleHeading({level:1}).run(),<Heading1 size={16}/>)}
          {toolbarButton(editor.isActive("heading",{level:2}),"Heading 2",()=>editor.chain().focus().toggleHeading({level:2}).run(),<Heading2 size={16}/>)}
          {toolbarButton(editor.isActive("heading",{level:3}),"Heading 3",()=>editor.chain().focus().toggleHeading({level:3}).run(),<Heading3 size={16}/>)}
          {toolbarButton(editor.isActive("bulletList"),"Bullet list",()=>editor.chain().focus().toggleBulletList().run(),<List size={16}/>)}
          {toolbarButton(editor.isActive("orderedList"),"Numbered list",()=>editor.chain().focus().toggleOrderedList().run(),<ListOrdered size={16}/>)}
          {toolbarButton(editor.isActive({textAlign:"left"}),"Align left",()=>editor.chain().focus().setTextAlign("left").run(),<AlignLeft size={16}/>)}
          {toolbarButton(editor.isActive({textAlign:"center"}),"Align center",()=>editor.chain().focus().setTextAlign("center").run(),<AlignCenter size={16}/>)}
          {toolbarButton(editor.isActive({textAlign:"right"}),"Align right",()=>editor.chain().focus().setTextAlign("right").run(),<AlignRight size={16}/>)}
          {toolbarButton(false,"Undo",()=>editor.chain().focus().undo().run(),<Undo2 size={16}/>)}
          {toolbarButton(false,"Redo",()=>editor.chain().focus().redo().run(),<Redo2 size={16}/>)}
        </div>
      </div>}

      <div className="mx-auto max-w-[860px] px-3 py-8 sm:px-6">
        <div className="min-h-[calc(100vh-190px)] rounded-sm border border-zinc-200 bg-white px-6 py-10 shadow-[0_8px_30px_rgba(15,23,42,.06)] sm:px-16 sm:py-14">
          <EditorContent editor={editor} className="doc-prose min-h-[420px] text-[17px] leading-8 outline-none"/>
        </div>
      </div>
      {shareOpen && <ShareDialog documentId={initial.id} onClose={()=>setShareOpen(false)}/>}
    </main>
  );
}
