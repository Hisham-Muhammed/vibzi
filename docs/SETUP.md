# Vibzi — standalone web app

See the Instagram / Snapchat IDs of people near you (within 500 m by
default). Login page first with Google sign-in, then Radar / Nearby /
My IDs. Exact location is never shown — only an approximate distance,
and only while you are visible too. You auto-hide 5 minutes after your
last location update.

This is a real standalone app (not a Muse space): a zero-dependency
Node server (`server/server.js`), a plain HTML/CSS/JS frontend
(`public/`), and Supabase (Postgres) for storage. Google sign-in uses
Google Identity Services; the server verifies the Google ID token
before creating a session.

## What you need (all free to start)

1. A **Supabase** account — database.
2. A **Google Cloud** OAuth Web client — you already have one from
   Cricket Manager Worlds; you can reuse it or make a new one for Vibzi.
3. A **Render** account — hosting (free tier).
4. A **GitHub** repo containing this `vibzi-app` folder (Render deploys
   from GitHub).

⚠️ Secrets rule: never paste the Supabase **service role key** or any
client secret into chat or frontend code. They go only into Render's
Environment settings.

---

## Step 1 — Create the Supabase project

1. Go to https://supabase.com → sign in → **New project**.
2. Name: `vibzi`. Set a database password (save it somewhere safe).
   Region: pick the closest (e.g. Mumbai / Singapore). Create.
3. Wait ~2 minutes for the project to finish setting up.
4. Left menu → **SQL Editor** → **New query**.
5. Open `supabase/schema.sql` from this folder, copy everything, paste
   it into the editor, click **Run**. You should see "Success".
6. Left menu → **Settings → API**. Keep this page open; you need:
   - **Project URL** (looks like `https://abcd1234.supabase.co`)
   - **service_role** key (under "Project API keys" — click reveal).
     This is a secret; it goes into Render only.

## Step 2 — Put the code on GitHub

1. Create a new GitHub repository, e.g. `vibzi`.
2. Upload the **contents of this `vibzi-app` folder** to the repo root
   (so `package.json`, `render.yaml`, `server/`, `public/` are at the
   top level).

## Step 3 — Deploy on Render

1. Go to https://render.com → sign in with GitHub.
2. **New → Blueprint** → connect the `vibzi` repo. Render reads
   `render.yaml` and creates a free web service named `vibzi`.
   (Or: **New → Web Service**, runtime Node, build command empty,
   start command `node server/server.js`.)
3. Open the service → **Environment** → add these variables:

   | Key | Value |
   |---|---|
   | `GOOGLE_CLIENT_ID` | your OAuth Web client ID (Step 4) |
   | `SESSION_SECRET` | any long random string (Blueprint generates one) |
   | `SUPABASE_URL` | Project URL from Step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key from Step 1 |

4. Deploy. When it finishes you get a URL like
   `https://vibzi.onrender.com`. Open it — you should see the Vibzi
   login page. (Free tier sleeps after inactivity; first load can take
   ~30–60 seconds. That is normal.)

## Step 4 — Google sign-in setup

1. Go to https://console.cloud.google.com → APIs & Services →
   **Credentials**.
2. Open your OAuth 2.0 **Web client** (or create one:
   Create credentials → OAuth client ID → Web application).
3. Under **Authorized JavaScript origins** → **Add URI** → paste your
   Render URL exactly, e.g. `https://vibzi.onrender.com`
   (no trailing slash, no path).
4. **Save**. Wait 2–5 minutes for Google to apply it.
5. Copy the **Client ID** (ends with `.apps.googleusercontent.com`)
   into Render's `GOOGLE_CLIENT_ID` environment variable (Step 3),
   then redeploy/restart the service.
6. Open your Render URL → the Google button should appear → sign in
   with any Google account. A different Google account = a different
   Vibzi user, so phone + laptop with two accounts can test the radar.

Notes:
- No redirect URI is needed for this sign-in method (ID token flow).
- If you later use a custom domain, add that origin too.
- The client ID is a public value, not a secret. The client **secret**
  is not used by this app at all.

## Step 5 — Test it

1. Phone: open the Render URL, Google login, add your Insta ID in
   **My IDs**, save, tap **Go visible**, allow location.
2. Laptop: open the same URL, login with a **different** Google
   account, add an ID, **Go visible**, allow location.
3. Both in the same place → each should see the other on the radar
   and in Nearby, with photo and IDs, distance shown approximately.

## Run locally (optional)

```bash
cd vibzi-app
node server/server.js
# open http://localhost:3000
```

Without env vars it runs with an in-memory store and Google login
disabled (the login page says so). To test Google login locally, set
`GOOGLE_CLIENT_ID` and add `http://localhost:3000` to the OAuth
client's Authorized JavaScript origins.

## How it works / privacy

- **Mutual visibility:** you only see people while you are visible.
- **Approximate only:** the server returns distance buckets
  ("about 100–250 m") and a schematic radar ring/sector — never exact
  coordinates or exact metres.
- **Auto-hide:** visibility expires 5 minutes after the last location
  update; the app refreshes it every minute while open.
- **Sanity checks:** impossible location jumps (>300 km/h) and very
  imprecise fixes are rejected.
- **No phone numbers**, by design. Instagram + Snapchat IDs only.
- Database access is server-only: Row Level Security is on with no
  public policies, so the Supabase anon key can read nothing.

## Later: Android app for Play Store (Capacitor)

When the web version works and you want it on the Play Store:

1. Install Capacitor in a copy of this project:
   `npm install @capacitor/core @capacitor/cli @capacitor/android`
   then `npx cap init Vibzi com.hisham.vibzi --web-dir=public`
   and `npx cap add android`.
2. Point the app at your deployed server: in `capacitor.config.json`
   set `"server": { "url": "https://vibzi.onrender.com" }` for a quick
   first version, or bundle `public/` and change API calls to the full
   server URL.
3. Google sign-in inside an Android WebView needs care: Google blocks
   OAuth in embedded WebViews. The proper route is the native
   `@capacitor-community/google-sign-in` plugin (or Credential Manager)
   with an **Android OAuth client** (package name + SHA-1) in Google
   Cloud, sending the ID token to the same `/api/auth/google` endpoint.
   The server check stays the same; only the token's audience list
   needs the Android client ID added.
4. Add location permission (`ACCESS_FINE_LOCATION`) in
   `AndroidManifest.xml`, a privacy policy URL (required by Play for
   location apps), then build a signed AAB in Android Studio and upload
   with your Play developer account ($25 one-time).

## File map

```
vibzi-app/
  server/server.js     API + static hosting (zero dependencies)
  public/index.html    login page + app sections
  public/styles.css    cream / deep-green / orange Kerala theme
  public/app.js        frontend logic, EN/ML strings, SVG wallpapers
  public/logo.svg      Vibzi logo
  supabase/schema.sql  database table + RLS (run once)
  render.yaml          Render Blueprint (free tier)
  .env.example         environment variable names (no real values)
  package.json         npm start
```

## Private visitor stats (/stats.html)

The app counts daily page visits, unique visitors (daily-rotating
hash — raw IPs are never stored), new signups, Go-visible taps and
messages sent, in the `vibzi_stats` + `vibzi_visitors` tables (see
the end of `supabase/schema.sql`). Bots and uptime pings are excluded.

To enable on an existing install, run the stats section at the end of
`supabase/schema.sql` once in the Supabase SQL Editor. Until then the
app works normally and the stats page just says "not set up yet".

To view: log in at https://vibzi.onrender.com with the admin Gmail
(hisham7muhammed@gmail.com), then open
https://vibzi.onrender.com/stats.html — today + last 14 days, plus
total registered users. Any other account gets "private" (403), and
logged-out visitors are asked to log in first (401).
