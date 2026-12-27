# How to Update Events & Member Photos (Zero Coding Needed)

Your site reads all **events** and **team members** directly from one file: `src/lib/data.ts`.
When you push to GitHub, **Vercel automatically rebuilds and updates the live site**.

---

## 1. Upload Images (Two Easy Folders)
Put images straight into these folders (you can even drag-and-drop them right on **github.com** → *Add file → Upload files*):

- **Event posters/photos**: `public/events/` (example: `public/events/hackathon-2026.jpg`)
- **Member profile photos**: `public/team/` (example: `public/team/nuzhat.jpg`)

> Tip: Use lowercase filenames with no spaces (e.g. `ai-workshop.jpg` instead of `AI Workshop Final (1).JPG`). Square photos work best for team avatars; landscape (16:9) works best for event banners.

---

## 2. Add or Update an Event
Open **`src/lib/data.ts`**, find `export const events: Event[] = [`, and copy/edit an entry:

```ts
{
  id: 7,
  title: "IoT Hardware Sprint",
  date: "2026-02-20",
  time: "10:00 AM - 04:00 PM",
  venue: "ECS Lab 302",
  type: "Workshop",
  description: "Hands-on ESP32 sensors, MQTT dashboards, and live demos.",
  registrationLink: "https://forms.gle/YOUR_FORM_LINK", // opens directly in a new tab!
  image: "/events/iot-sprint.jpg", // file inside public/events/
  spots: 60,
  registered: 12,
  isPast: false, // change to true once finished
},
```

- If `registrationLink` is a full `https://...` URL, the **Register Now** button opens that form directly. If left as `"#"`, it routes to `/join`.
- If you haven't made a poster yet, leave `image: ""` — the card automatically shows a clean Royal Blue placeholder badge.

---

## 3. Add or Update a Member Profile Photo
Open **`src/lib/data.ts`**, find `export const teamMembers: TeamMember[] = [`, locate the member, and set `image`:

```ts
{
  id: 13,
  name: "Nuzhat Neverekar",
  ...
  image: "/team/nuzhat.jpg", // file inside public/team/
},
```

- If `image` is left as `""` (or a filename is misspelled), the card automatically falls back to stylish initials — no broken image icon ever shows up.
- To update via GitHub without VS Code: open `src/lib/data.ts` on GitHub → click the **pencil icon** → edit → **Commit changes**. Vercel deploys in ~30 seconds.

---

## Alternative: Vercel Blob URLs
If you prefer hosting large images outside Git, upload them in your **Vercel Dashboard → Storage → Blob** and paste the generated `https://...public.blob.vercel-storage.com/...` link directly into `image:`. Both local `/team/...` paths and Blob URLs work side by side.
