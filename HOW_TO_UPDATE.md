# How to Upload Images with Vercel Blob (Auto-Sorted & Secure)

Your images stay completely out of Git/public folders—everything uploads directly to **Vercel Blob Storage** and auto-sorts into `events/` and `team/`, protected by a private upload key.

## One-Time Setup (in Vercel Dashboard)
1. Open your project in the Vercel Dashboard → **Storage** → ensure your **Blob Store** is connected (this automatically sets `BLOB_READ_WRITE_TOKEN`).
2. Go to **Settings → Environment Variables** and add:
   - **Name**: `ADMIN_UPLOAD_KEY`
   - **Value**: any strong password (at least 6 characters)
3. **Redeploy** the project once so the new variable is active.

## Uploading & Auto-Sorting Images
1. Visit the **`/admin`** route on your deployed site (there is no public link to this page).
2. Enter your `ADMIN_UPLOAD_KEY` to unlock the vault (stored only in `sessionStorage` until you close the tab).
3. Pick **Events (`events/`)** or **Team Photos (`team/`)**.
4. Optional: type a clean label (like `iot-workshop-2026` or `nuzhat-neverekar`).
5. **Drag & drop** (or click to pick) a JPG, PNG, WebP, or GIF (max 5 MB).
   - It automatically uploads to Vercel Blob under `events/` or `team/` with a clean slugified filename and sorts **newest first**.

## Linking an Uploaded Image in `src/lib/data.ts`
Click **Snippet** on any uploaded image card to copy the ready-to-paste `image: "..."` line for the matching entry inside `events` or `teamMembers` in **`src/lib/data.ts`**, then commit & push (Vercel redeploys automatically).

> For event registration links, paste any Google Form, Unstop, or Luma link into `registrationLink` and the **Register Now** button opens it directly in a new tab.
