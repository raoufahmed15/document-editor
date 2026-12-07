# DocSpace Architecture

## System

Next.js App Router serves the UI and Route Handlers. Supabase provides PostgreSQL, Auth, and RLS. Browser interactions call same-origin API routes; route handlers verify the authenticated user and apply Zod validation.

## Data

- `profiles` mirrors authenticated users.
- `documents` stores title, Tiptap JSONB content, owner, and timestamps.
- `document_shares` stores recipient, document, and `viewer`/`editor` permission.

`updated_at` is maintained by a database trigger.

## Authorization

RLS protects document access and mutations. The `document_permission` security-definer function resolves owner/editor/viewer access without recursive RLS checks. Route Handlers additionally check ownership and editing rights. Only owners may rename, delete, share, or change share permissions.

## Editor and autosave

Tiptap stores structured JSON. Editor updates debounce for 700 ms, then a serialized save queue prevents overlapping writes from persisting out of order. Pending edits are flushed on editor blur, before in-app navigation, and on page hide. A request revision prevents stale responses from changing the save status. The UI reports Saved only after the API confirms persistence.

## Sharing

An owner-authorized security-definer database function looks up a recipient by normalized email. It verifies document ownership before returning an account ID, so no service-role key is needed. The recipient must already have a DocSpace account.

Profile RLS allows users to see only their own profile and the profile of collaborators on documents they own or can access.

## Import

TXT and Markdown uploads are limited to 1 MB. Server-side validation checks extension, MIME, size, and content. Markdown headings, emphasis, paragraphs, and lists become Tiptap JSON.

## Tradeoffs

DOCX and real-time collaborative cursors are deferred. Supabase Realtime is not required for the MVP.
