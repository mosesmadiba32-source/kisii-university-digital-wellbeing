# Putting Kisii University Digital Wellbeing online with Vercel

The site runs on **Vercel**. The database is **Turso** (hosted SQLite: same tables as on the laptop) and uploaded
photos go to **Vercel Blob**. Both are added from inside Vercel and fill in their own keys.
Every `git push` to `main` redeploys the site automatically. The database is set up/upgraded during each deploy
(`vercel-build` runs `scripts/db.ts`, then `next build`), keeping all saved requests and edited texts.

## 1. Create the project
1. Go to **vercel.com** → **Sign Up** → **Continue with GitHub** (use the GitHub account that owns the repository).
2. **Add New… → Project** → find `kisii-university-digital-wellbeing` → **Import**.
3. **Project Name:** `kisii-wellbeing` (the address becomes `https://kisii-wellbeing.vercel.app` if that name is free;
   Vercel shows the final address on the next screens).
4. **Root Directory → Edit →** choose `frontend` → **Continue**. Framework Preset: **Next.js** (automatic).
5. Open **Environment Variables** and add (one per line, Name = Value):

| Name | Value |
|---|---|
| `AUTH_SECRET` | a new random value (see below) |
| `DATA_KEY` | another new random value. **Save it somewhere safe: if it is lost, stored messages cannot be read.** |
| `APP_URL` | `https://kisii-wellbeing.vercel.app` (your real address, no `/` at the end) |
| `GOOGLE_CLIENT_ID` | from Google Cloud → Google Auth Platform → Clients → Wellbeing app |
| `GOOGLE_CLIENT_SECRET` | the `GOCSPX-…` secret |
| `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | `true` |
| `NEXT_PUBLIC_AUTH_KISII_ENABLED` | `false` |
| `ADMIN_EMAILS` | your Gmail (comma-separate several) |
| `DEV_LOGIN` | `false` |

Make a random value on the laptop: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

6. Press **Deploy**. The first deploy **fails at "Database"** because there is no database yet. That is expected: continue.

## 2. Add the database (Turso)
1. Open the project → **Storage** tab → **Create Database** (or **Browse Marketplace**) → **Turso** → **Continue**.
2. Choose the free plan, a region close to Kenya if offered, name `kisii-wellbeing-db` → **Create** → **Connect** to the
   `kisii-wellbeing` project for **Production** and **Preview**.
3. Check **Settings → Environment Variables**: you must now see **`TURSO_DATABASE_URL`** and **`TURSO_AUTH_TOKEN`**.
   If Turso used other names, add these two names yourself with the same values.

## 3. Add photo storage (Vercel Blob)
1. **Storage** tab → **Create** → **Blob** → name `kisii-wellbeing-photos` → access **Public** → **Create** → connect to
   the project (Production and Preview).
2. **Settings → Environment Variables** now shows `BLOB_READ_WRITE_TOKEN` (or `BLOB_STORE_ID`).

## 4. Deploy again
**Deployments** tab → the latest deployment → **⋯ → Redeploy**. In the build log you must see
`Database ready at libsql://… Content keys: 37 added …` and then the Next.js build finishing. The status turns **Ready**.

## 5. Google sign-in for the live address
Google Cloud → **Google Auth Platform → Clients → Wellbeing app → Authorised redirect URIs → + Add URI**:
```
https://kisii-wellbeing.vercel.app/api/auth/google/callback
```
(use your real address; keep the localhost one). **Save**. Changes can take a few minutes.
- For the judges, either add their Gmail accounts in **Audience → Test users**, or press **Audience → Publish app**
  so any Google account can sign in. The app asks only for basic sign-in (email), which normally needs no review.

## 6. First check on the live site
1. Open the address → landing page loads with the padlock (HTTPS).
2. **Sign In → Continue with Google** with the Gmail in `ADMIN_EMAILS` → you land on `/admin`.
3. Admin → Settings → Security shows "Test login: Off".
4. Admin → Helpers → **Invite Helper** with a counsellor's Gmail → they sign in → they land on `/helper`.
5. Another Gmail signs in → lands on `/home` → books a session → admin assigns → helper replies → student sees it.
6. Admin → Content → upload a photo → it shows (stored in Vercel Blob).

## Notes
- **Updates:** push to GitHub `main` → Vercel redeploys and upgrades the database automatically.
- **Backups:** Turso keeps point-in-time backups of the database (see the Turso dashboard for the period on your plan).
- **Custom address later:** Vercel → Settings → Domains (for example `wellbeing.kisiiuniversity.ac.ke` from ICT); then
  change `APP_URL`, add the new redirect URI in Google, and redeploy.
- **Laptop:** nothing changes. Without `TURSO_DATABASE_URL` the laptop uses `./data/app.db`; without a Blob token
  photos are saved in `./data/uploads`.
- **Plans:** Vercel's free Hobby plan is meant for personal, non-commercial projects, fine for the pitch. For the
  university's official use, move to a Pro plan or the university's own hosting.
