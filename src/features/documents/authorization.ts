export type Permission = "owner" | "editor" | "viewer";

export function canEdit(permission: Permission) {
  return permission === "owner" || permission === "editor";
}

export function canManage(permission: Permission) {
  return permission === "owner";
}
