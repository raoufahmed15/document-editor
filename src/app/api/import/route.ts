import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseImportedText, validateImportFile } from "@/features/file-import/parser";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file selected" }, { status: 400 });
  try {
    validateImportFile(file.name, file.type, file.size);
    const text = await file.text();
    const content = parseImportedText(file.name, text);
    const title = file.name.replace(/\.(txt|md)$/i, "").trim() || "Imported Document";
    const { data, error } = await supabase
      .from("documents")
      .insert({ title: title.slice(0, 200), content, owner_id: user.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ document: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Import failed" }, { status: 400 });
  }
}
