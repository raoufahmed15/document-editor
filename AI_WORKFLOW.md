# AI Workflow

## Tools

- Copilot AI assistant using the Copilot SDK in VS Code
- npm and Next.js scaffolding
- TypeScript, Vitest, ESLint, and Next.js build tooling

## AI contributions

AI generated the initial structure, Supabase migration, API routes, validation, Tiptap editor, dashboard, sharing UI, tests, and documentation. AI also reviewed build failures and fixed strict-TypeScript and Next.js prerender issues.

## Human decisions

- TXT/Markdown import is limited to 1 MB.
- DOCX and real-time collaboration are deferred.
- Cache Components is disabled for compatibility with dynamic authenticated pages.
- Supabase is the source of truth; no fake authentication fallback is used.

## Verification

- Vitest: 6 tests passed.
- TypeScript: `npx tsc --noEmit` passed.
- ESLint: `npm run lint` passed after fixing duplicate Tiptap extensions and lint findings.
- Production build: passed with the local Supabase configuration.
- Supabase is configured locally; a public deployment has not been created.
