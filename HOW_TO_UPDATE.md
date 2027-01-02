# Elite Club operations

## Local preview

Use Node 24 and PostgreSQL with the command line tools on your PATH. Run
`npm ci`, `sh scripts/local-db.sh`, `npm run build`, then
`npm start -- -H 127.0.0.1 -p 3187`. For active editing use `npm run dev`
instead of the production build and server. Stop any server sharing the
same .next directory before rebuilding.

The local database runs on loopback port 56648. Its data lives in
`~/.elite-club-local`. The setup script generates server-only credentials
in the ignored, owner-readable `.env.local`. Use ADMIN_UPLOAD_KEY in the
Owner / Admin tab of /admin. Keep this file out of exports and source control.
Restart the database after a reboot with `sh scripts/local-db.sh`.
Stop it with `pg_ctl -D "$HOME/.elite-club-local/data" stop`.

Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`.
After building, `node tests/membership.integration.mjs` runs the membership
flow against a throwaway database in that local cluster using port 3191.
If an old deleted route appears only in a generated validator, stop the dev
server and move the stale .next/dev directory aside.

## Production cutover

1. Pause edits and registrations on the old deployment. Restrict access to
   previously public JSON, including old versions and backups, as soon as
   possible. Preserve a trusted export outside the repository. A new deployment
   cannot revoke legacy public URLs or access to downloaded copies.
2. Create a dedicated private PostgreSQL database. Run
   `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/private.sql` with a
   provisioning role. The application needs schema usage and table CRUD in
   elite_private. Keep the schema off public data APIs. Use a pooled connection
   with transport encryption and enable managed database backups.
3. If migrating, supply the trusted export directory to
   `node scripts/import-private.mjs /path/to/export` with DATABASE_URL set.
   The importer accepts meta/site-content.json, meta/workspace-state.json,
   meta/attendance-log.json, meta/passes-log.json, meta/events.json,
   meta/assignments.json and backups/site-content-YYYY-MM-DD.json. It requires
   an empty destination and rolls back on error. Review public content,
   compare counts and confirm the backup before retiring old files.
4. Configure DATABASE_URL and new independent, random ADMIN_UPLOAD_KEY,
   SESSION_SECRET and CRON_SECRET values on the server. Never reuse the
   local credentials. Connect public Vercel Blob only for public image uploads.
   The health route reports configuration flags. Check actual saves and reads
   on staging before reopening production. Cron keeps 14 site-content
   snapshots in the same database. They do not cover the other tables.
5. Reset imported staff passwords and reactivate authorized accounts in Roles.
   Imported passes are pending with no working code. Verify each identity,
   replace their code in Passes and deliver it privately. Review any prior
   exposure with the club's data owner. Retire old public JSON and cached
   copies, including previous backups. Clear legacy browser site data on
   shared devices after preserving any needed local drafts or notes.

## Membership and events

- The homepage and /join share a form. The quiz can select a preferred track.
  Submit once and save the private code in a password manager. The server
  stores a hash. Anyone with the code can access the dashboard. Close it
  when finished on a shared computer.
- Open Admin → Passes. Verify identity independently before approval. A roll
  number alone does not prove identity. Replace a lost code only after
  rechecking the person. Replacement invalidates the old code immediately.
  Deleting a pass also deletes the associated event registrations.
- In Events, set the date, time, venue and number of spots. Enable club
  registration for members, or provide an external HTTP or HTTPS form.
  External forms require manual counts and do not feed attendance or
  certificates. Publish by clearing the draft flag and saving the event.
- With club registration enabled, approved members reserve seats through
  /join?dashboard=1. In Admin → Passes, refresh for registration and
  attendance counts. On the event day, display a check-in QR for five minutes.
  Generating a new code invalidates the last one. Hiding it only hides the
  display. Use the deployed HTTPS address for phones. A loopback preview
  address works only on the same machine.
- Students scan, enter their private code and confirm check-in. The dashboard
  provides a PNG participation certificate after attendance. These are
  participation keepsakes without a digital signature. A QR can be forwarded,
  so supervise check-in when physical presence matters.
- Events move to /events?past=1 after the listed day ends in India. Retain
  the original event and its ID to preserve certificate access. Changing its
  title or date also changes future downloads.
- Upload public JPG, PNG, WebP or GIF images up to 5 MB through Media. Assign
  each to its event or team member. Hiding a gallery item does not revoke
  the public image URL.

## Student hub

The owner can manage Projects, Resources, Opportunities and Achievements
under **Admin → Student hub**. Choose a collection and select Add entry
or Edit. New entries start as private drafts. Clear Keep as draft and
select Publish when the content is ready. Use View to check the public
page. If someone saves in a different tab first, copy your unsaved changes
and reload the editor before retrying.

- Projects can link to a working demo and a separate source repository.
  Credit the team and add a public cover image if available.
- Resources need a destination before publication. Place site-hosted
  downloads in `public/guides` and enter a link such as
  `/guides/lab-notebook.csv`. Use HTTPS for external resources.
- Opportunities accept a deadline. Entries stay current through the end of
  that day in India and then move to Closed. Leave the deadline blank for
  evergreen directories. Confirm application dates with each provider.
- Achievements can show a milestone date, credit, image and supporting link.
  Obtain permission before publishing names or photographs.

The initial content comes from `src/lib/discoverStore.ts`. The first editor
save persists the full collection to `meta/discover.json` in the private
PostgreSQL documents table. Daily backup runs keep up to 14 separate student
hub snapshots there, including drafts. The general CMS JSON export covers
different sections. Keep a full database backup for restoration.

Bookmarks are stored in the current browser. Shared links point to the
published entry and do not include the visitor's bookmarks or filters.

## Release checks

Set NEXT_PUBLIC_SITE_URL to the canonical HTTPS origin before building.
It defaults to the Vercel production domain when available, then
https://elite-club-website.vercel.app. Check the generated sitemap after changing domains.

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm audit --omit=dev`,
and `npm run build`. With the production preview running on port 3187,
run `node tests/public.integration.mjs` to check the initial HTML of all
12 public pages, crawler directives, social images, 404 handling and readiness.

Monitor /api/health for process liveness and /api/health?ready=1 for
database table access and presence of session, admin and cron secrets.
The readiness check returns 503 when those checks fail. It does not test
write access, secret strength, scheduled backups or image uploads.
Verify those separately on staging before opening registration.

## Existing PostgreSQL connection on Vercel

Use the elite-club-website project and scope DATABASE_URL to Production.
Use a separate test database for preview builds. Never enable production
database credentials on untrusted branch previews. Run scripts/private.sql
once through the provider's SQL console using the intended schema owner.
For a separate runtime role, grant USAGE on schema elite_private and
SELECT, INSERT, UPDATE, DELETE on its three tables. Confirm the connection
is encrypted and the schema is private. Do not point this at a shared
database with conflicting elite_private tables.

The production npm build runs a read-only preflight. It checks required
settings, the schema and permissions. It never imports records or changes
tables. To run it separately in an environment with settings already
injected, use npm run check:production. Vercel variable changes apply to
new deployments. Do not release until the legacy data review is complete.

After deploying, sign in to /admin as owner and open Overview → Deployment
checks. Check image upload and removal using a non-sensitive test image.
Verify cron after the next 02:00 UTC run. A recent content snapshot covers
only content or student hub data. Confirm provider backups separately.
