# Qraft — Dynamic QR Code Management Platform

Multi-user SaaS for creating, customizing, managing, and tracking dynamic QR codes.

**Stack:** React + Vite + TypeScript · Tailwind CSS · Netlify Functions · Netlify Blobs

**Auth note:** There is no email platform. Password recovery uses **one-time recovery codes** shown once at signup (not Netlify Identity email reset).

---

## Architecture (Phase 1)

```
src/                     React app (UI only — no private Blob access)
  components/            UI + layout
  pages/                 Routes
  hooks/                 Auth context
  services/              Client API calls to Netlify Functions
  types/                 Shared TypeScript models

netlify/functions/       Server-side API
  _shared/               Auth, storage adapter, validation, keys
  auth-*.ts              Register / login / logout / me / recover
```

### Blob stores

| Store | Purpose |
|---|---|
| `user-profiles` | Profiles + auth records (password + recovery hashes) |
| `qr-codes` | QR records (Phase 2+) |
| `qr-folders` | Folders / campaigns |
| `qr-assets` | Asset metadata + files |
| `qr-exports` | Export artifacts |
| `scan-events` | Immutable scan events |
| `engagement-events` | Clicks / downloads |
| `analytics-summaries` | Aggregates |
| `qr-indexes` | Email + shortCode indexes |

All storage goes through `getStorage()` (`NetlifyBlobsAdapter`) so structured data can move to Postgres later without rewriting call sites.

### Auth model

1. Register → bcrypt password, create profile, seed default folders, issue **10 recovery codes** (shown once; only hashes stored).
2. Login → JWT in `HttpOnly` cookie (`qraft_session`).
3. Recover → email + unused recovery code + new password (code is consumed).
4. Ownership is always taken from the verified session on the server — never from client-supplied `userId`.

Google OAuth is deferred until OAuth credentials are available.

---

## Local development

Functions require the Netlify Dev proxy:

```bash
npm install
cp .env.example .env   # set JWT_SECRET
npm run dev:netlify    # http://localhost:8888
```

`npm run dev` alone serves the Vite UI but **will not** run Functions.

**Local storage:** unlinked / offline `netlify dev` uses a filesystem adapter under `.data/blobs/` (gitignored). Hosted Netlify deploys use Netlify Blobs automatically. To force Blobs in local linked-site mode: `USE_NETLIFY_BLOBS=true`.

**Note:** TypeScript is pinned to 5.8 for Netlify CLI compatibility (TS 7 breaks `netlify dev`).

### Deploy to Netlify

1. Connect the repo in Netlify.
2. Build command: `npm run build` · Publish: `dist` · Functions: `netlify/functions`
3. Set site env: `JWT_SECRET` (32+ random chars).
4. Blobs are available automatically on Netlify-hosted sites.

---

## Phase 1 checklist

- [x] Vite + React + TypeScript + Tailwind
- [x] Netlify config + Functions
- [x] Storage adapter + named Blob stores + key scheme (+ local FS fallback)
- [x] Typed data models
- [x] Register / login / logout
- [x] Recovery codes (signup + recover flow) — **no email**
- [x] User profiles + default folders
- [x] Session cookie + `/auth-me`
- [x] App shell + sidebar navigation
- [x] Private dashboard skeleton
- [x] Typecheck + production build verified
- [x] Auth API smoke-tested locally
- [ ] Settings page (profile edits) — next small item
- [ ] Google auth — deferred (needs provider credentials)

## Phase 2 checklist

- [x] Dynamic website QR creation wizard
- [x] Permanent `/q/:shortCode` URLs (destination edits keep the same code)
- [x] Designer: colors, palettes, patterns, eyes, logo, sticker CTA
- [x] Live preview modes
- [x] PNG / SVG / JPG / PDF exports
- [x] QR list, detail, duplicate, pause/resume, delete
- [x] Scan event recording + basic analytics
- [x] Dashboard wired to real counts

## Next: Phase 3

Folders management UI, multi-link / PDF / image / video / GIF / file / CV destinations.
