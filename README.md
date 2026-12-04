# BTEC Assignment Guardian

An evidence-led BTEC assignment review workspace built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Better Auth, Prisma, and SQLite.

## What works

- Better Auth email/password registration, login, sessions, and logout.
- English and Arabic interfaces with saved language preference, Arabic RTL layout, and a locally bundled Tajawal font.
- First-time student onboarding and editable profile settings for BTEC qualification, subject area, study level, feedback language, and learning goals.
- Student-only dashboard, assignment history, assignment deletion, and revision linking.
- Multi-file uploads for PDF, DOCX, PPTX, XLSX, PNG/JPG, and ZIP project archives.
- Server-side document text extraction for PDF, DOCX, PPTX, XLSX, and text/source files inside ZIP archives.
- Additional supporting files are included in the analysis context; analysis is blocked when any uploaded brief/evidence file has no readable text.
- Criteria-by-criteria advisory reports with evidence quotes checked against extracted submission text.
- Assignment-specific learning assistant using the uploaded brief and submission.
- Student profile context and selected feedback language are included in assignment-specific AI coaching.
- Responsive interface, accessible controls, theme switching, progress and extraction feedback.

## Requirements

- Node.js 20.9+
- SQLite (local database file; no separate database server required)
- An OpenAI-compatible Chat Completions API key for analysis and assignment chat

## Local setup

1. Install packages:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env`. The default `DATABASE_URL` uses a local SQLite database at `dev.db` in the project root. Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters. For example, generate one with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

3. Configure the database and generate the Prisma client:

   ```powershell
   npm run db:generate
   npm run db:migrate
   ```

4. For AI analysis, set `AI_API_KEY` (or `OPENAI_API_KEY`). The app defaults to the `gpt-5.2` model; optionally set `AI_MODEL` to use another model. `AI_BASE_URL` defaults to `https://api.openai.com/v1` and can point to another OpenAI-compatible provider. These settings are read only on the server.

5. Start the app:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000`.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | SQLite database URL used by Prisma (default: `file:./dev.db`) |
| `BETTER_AUTH_SECRET` | Yes | Secret used to sign Better Auth cookies and tokens |
| `BETTER_AUTH_URL` | Recommended | Canonical server-side application URL |
| `NEXT_PUBLIC_APP_URL` | Recommended | Browser-side auth URL, e.g. `http://localhost:3000` |
| `AI_API_KEY` | For AI features | Provider key; `OPENAI_API_KEY` is accepted as a fallback |
| `AI_MODEL` | Optional | Provider model name; defaults to `gpt-5.2` |
| `AI_BASE_URL` | Optional | OpenAI-compatible API base URL |
| `UPLOAD_DIR` | Optional | Private local upload directory; defaults to `.data/uploads` |

If no AI key is configured, uploads and text extraction still work. Analysis and chat return a clear configuration error; the application does not create placeholder reports. Image OCR is not configured in the MVP, so image files are retained and explicitly marked as needing OCR rather than being described as analyzed.
For a single review, extracted text is limited to 30,000 characters for briefs and 45,000 characters for submitted/supporting evidence; larger reviews are rejected rather than silently truncated.

## Languages and student profile

The interface defaults to English. Students can switch to Arabic at any time; their authenticated preference is saved to their profile and unauthenticated selections are retained in a locale cookie. Arabic pages render with RTL direction and Tajawal typography. AI feedback language is stored separately from interface language.

New accounts complete the six-step onboarding before entering the workspace. Onboarding answers and progress are stored on the user's existing profile row. Profile settings can be edited later or used to revisit onboarding.

## Privacy and assessment notes

- Uploaded files are stored outside `public/` and are associated with the authenticated student's assignments.
- Extracted text is sent to the configured AI provider only when a student explicitly requests analysis or uses assignment chat. Do not upload sensitive personal information.
- The default file backend is local disk. For multi-instance/production deployments, replace it with a private object-storage adapter and configure retention/backups.
- AI reports and assignment chat provide criterion-specific, evidence-led feedback with prioritized next steps. The analysis pipeline verifies criterion and submission quotes against extracted text before persisting a result.
- Readiness is the percentage of listed criteria marked as evidenced; it is not a predicted or awarded BTEC grade.
- AI feedback is advisory. Merit/Distinction dependencies are enforced only when explicitly identified in the brief, and the teacher makes the final assessment.
- Never commit `.env` or provider credentials.

## Useful commands

```powershell
npm run lint
npm run build
npm run db:studio
```
