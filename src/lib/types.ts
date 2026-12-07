export type JsonObject = Record<string, unknown>;

export type DocumentRecord = {
  id: string;
  title: string;
  content: JsonObject;
  owner_id: string;
  created_at: string;
  updated_at: string;
  owner?: { id: string; email: string; full_name: string | null } | null;
};

export type DocumentShare = {
  id: string;
  document_id: string;
  shared_with_user_id: string;
  permission: "viewer" | "editor";
  created_at: string;
  profile?: { id: string; email: string; full_name: string | null } | null;
};
