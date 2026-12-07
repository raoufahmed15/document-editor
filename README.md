# DocSpace

DocSpace is a collaborative document workspace built with Next.js, Supabase, Tiptap, and TypeScript.

## Features

- Supabase email/password authentication
- Create, rename, reopen, edit, and delete documents
- Tiptap rich-text editing with debounced autosave
- TXT and Markdown import
- Owner, editor, and viewer permissions
- Owner-managed sharing
- Owned and shared document views
- Row Level Security policies

## Prerequisites

- Node.js 24 or newer
- npm
- A Supabase project
- A Vercel account for deployment

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Apply `supabase/migrations/202612080001_initial.sql` in the Supabase SQL Editor.
4. Apply `supabase/migrations/202612080002_share_recipient_lookup.sql` for secure, owner-only recipient lookup.
5. Apply `supabase/migrations/202612080003_shared_profile_visibility.sql` to show collaborators' names to document owners and recipients.
6. Enable email/password authentication in Supabase.
7. Allow `http://localhost:3000/auth/callback` and your production `/auth/callback` URL in Supabase Auth redirect URLs.
8. Start the app:
   ```bash
   npm run dev
   ```

Use only the Supabase publishable key in the browser variable. Sharing recipient lookup is performed by an owner-authorized database function; no service-role key is needed.

## Testing

```bash
npm run lint
npm test
npx tsc --noEmit
npm run build
```

## Imports

Supported formats:
- `.txt`
- `.md`

Maximum file size: 1 MB. HTML and executable content are never interpreted as editor content.

## Deployment

Deploy to Vercel and configure all environment variables. Apply the Supabase migration and configure Auth redirect URLs before testing protected routes.
