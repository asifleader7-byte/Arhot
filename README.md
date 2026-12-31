# A.R.HOT🫦 — Premium Neon Video Streaming Platform

A modern, responsive, six-colour glowing video streaming platform featuring:

- **Six-Colour Animated Neon UI**: Deep obsidian black (`#050507`) with Electric Purple, Royal Blue, Neon Cyan, Hot Pink, Ruby Red, and Metallic Gold.
- **Dynamic Admin-Controlled Background**: Upload an image from Android or PC, adjust opacity, blur, brightness, dark readability overlay, position, and sizing (`cover` / `contain`), preview live, and persist globally.
- **Responsive Video Player**: HTML5 player with play/pause, volume, seek/progress bar, ±10s skip, fullscreen, keyboard shortcuts, loading indicator, error recovery, and YouTube/Vimeo embed support.
- **Complete Admin Dashboard** (`/admin`): Protected by verified Google Sign-In with 9 sections — Overview, Video Management, Category Management, Background Settings, Website Settings, Logo Management, Featured Videos, Basic Statistics, and Logout.
- **Vercel Ready**: Includes `vercel.json`, `.env.example`, and an optional reference SQL schema in `supabase/schema.sql`.

## Routes

- `/` — Public Streaming Homepage (Featured, Categories, Latest, Popular, Live Search)
- `/video/:id` — Individual Video Watch Page
- `/admin` — Secure Administrator Dashboard (hidden from ordinary visitors)

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. To open the Admin Dashboard, visit `http://localhost:3000/admin` and sign in with your verified administrator Google account (`asifleader7@gmail.com`).

## First-Time Database Setup

1. Sign in at `/admin`.
2. Click **Load Starter Library** in the Overview panel to save the starter categories, videos, and default background into Firestore.
3. From there you can upload your own videos, thumbnails, logo, and background images anytime.

## Media Uploads (Background, Logo, Thumbnails & Videos)

The uploader automatically compresses images on the client for fast mobile uploads and supports:

1. **Firebase Cloud Storage** (primary persistent cloud storage for production & Vercel deployments).
2. **Express `/api/upload` Fallback** (protected by Firebase ID token verification for local/preview environments before Storage rules are enabled).
3. **Direct HTTPS URLs** (MP4, WebM, YouTube, Vimeo, or external image URLs).

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project into [Vercel](https://vercel.com).
3. Keep the framework preset as **Vite**, build command `npm run build`, output directory `dist`.
4. Add environment variables from `.env.example` if needed (never commit real secrets).
5. Deploy. `vercel.json` automatically configures SPA routing and security headers.

## Future Advertisement Architecture

No advertisements or fake reward buttons are included in Phase 1. A clean provider interface lives in `src/lib/monetization/adProvider.ts` so a legitimate rewarded-ad SDK can be plugged in cleanly later.
