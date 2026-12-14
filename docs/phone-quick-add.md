# Phone quick add

A small web page for your phone. Sign in with Google, then add income and
expenses to the ledger, check how each budget is doing (totals, every line's
spending against its budget, income raised against goals), see and add links (with their notes), and add or tick
off to-dos. Everything lands in your Many Produce folder in Google Drive, and
the desktop app picks it up.

There's no server and no Many Produce account. The page runs in your phone's
browser and talks straight to your own Google Drive.

## Using it

1. On your computer, put your Many Produce vault folder inside Google Drive
   (install **Google Drive for desktop**, then move the folder into "My Drive"
   and open it from there in Many Produce).
2. On your phone, open the quick add page, sign in with the same Google
   account, and tap **Set up in Google Drive**. The page makes a folder called
   **Many Produce phone** in My Drive.
3. Once, on your computer, move **Many Produce phone** into your Many Produce
   folder (in Finder or File Explorer, or at drive.google.com). Moving it keeps
   the page's access to it.
4. Open Many Produce on your computer once. From then on the phone shows your
   projects, categories, money sources, links and to-dos.
5. Add things on the go. They show up in the desktop app within a minute or
   so of Google Drive syncing (or the next time you open it).

If you already set up the phone by choosing your folder, there's
nothing to redo: it keeps working.

(A self-hosted copy built with an API key also offers Google's folder chooser,
so you can pick your Many Produce folder directly instead of moving a folder.
See "Optional: the folder chooser" below.)

Tip: in Safari use **Share → Add to Home Screen**, in Chrome **⋮ → Add to Home
screen**, so it opens like an app.

No signal? Items wait on the phone and send when you're back online (keep the
page open, or open it again later).

### What the page can see

It asks for Google's narrowest Drive permission (`drive.file`). It can only
see the folder you choose and the files it creates itself. It can't read
anything else in your Drive, including your ledger, contracts or tax
documents.

### How it works

- Each item you add is one small file in `phone/` inside your vault, e.g.
  `phone/entry-mf3k2a9x1.json`. The phone never edits your real files, so it
  can't clash with changes made on the computer.
- The desktop app checks `phone/` when it opens, every minute, and whenever
  files change. It adds each item (income and expenses go to Transactions with
  "Added from phone" in the notes), then moves the file to
  `.manyproduce/trash/`. Each item is added once, even if a file turns up twice.
- The desktop app keeps `phone/snapshot.json` up to date with your projects,
  categories, money sources, links and open to-dos, which is what the phone
  shows.

## Hosting it (one-time setup)

The page is a static site built from this repo and published with GitHub
Pages. It needs a free Google Cloud project for sign-in.

### 1. Google Cloud

1. Go to <https://console.cloud.google.com/> and create a project (e.g. "Many Produce").
2. **APIs & Services → Library**: enable **Google Drive API**.
3. **Google Auth Platform → Branding** (the OAuth consent screen): app name
   "Many Produce", your support email, and the Pages address as the home page.
   Audience: **External**.
4. **Data access**: add the scope `https://www.googleapis.com/auth/drive.file`.
   It's a non-sensitive scope, so it doesn't need Google's security review.
5. **Clients → Create client → Web application**. Under **Authorized JavaScript
   origins** add `https://<your-github-username>.github.io` (and
   `http://localhost:1421` for testing). Copy the **Client ID**.
6. While the app is in **Testing**, only test users you add can sign in (up
   to 100). Click **Publish app** to let anyone sign in.

### 2. GitHub

1. Repo **Settings → Pages → Source: GitHub Actions**.
2. The published page's client ID is already in `src/mobile/drive.ts`. If you
   fork the repo, use your own: either edit that default, or add a repo
   variable (**Settings → Secrets and variables → Actions → Variables**):
   `GOOGLE_CLIENT_ID`.
3. Run the **Phone quick add (GitHub Pages)** workflow (it also runs on every
   push to `main`). The page is at
   `https://<your-github-username>.github.io/many-produce/`.

The client ID ends up in the public page. That's expected for web sign-in and
it isn't a secret: Google only accepts it from the origins you listed. The page
has **no API key**. Sign-in and every Drive call use the signed-in person's own
access token.

### Optional: the folder chooser

Google's folder chooser (the Picker) is the only part that needs an API key,
and that key would be visible in the page. Leave it out unless your Google
Cloud setup allows browser API keys. To turn it on: enable the **Google Picker
API**, create an API key restricted to **Websites**
`https://<your-github-username>.github.io/*` and to the Google Picker API, and
add repo variables `GOOGLE_API_KEY` (the key) and `GOOGLE_APP_ID` (the project
number, from the Cloud overview). The setup screen then shows **Choose your
Many Produce folder**.

### Running it locally

```bash
npm run phone:dev
# or, with your own client (and optionally the folder chooser):
VITE_GOOGLE_CLIENT_ID=… [VITE_GOOGLE_API_KEY=… VITE_GOOGLE_APP_ID=…] npm run phone:dev
```

## Limits

- **Google Drive only for now.** iCloud Drive has no way for a web page to
  reach it. Dropbox could be added the same way later.
- The phone can't edit or delete existing entries; do that on the computer.
- Sign-in lasts about an hour; after that the page asks you to sign in again
  (one tap) before it sends anything waiting.
