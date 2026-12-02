# BECE Vault website

A React + Vite site that browses the notes stored in this repository (`Semester_*`, `Electives`, ...).

```bash
cd Website
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```

## How the notes get in

There is no hand-maintained file list. `plugins/notes.ts` scans the note folders in the repository root at dev/build time and exposes them as `virtual:notes-manifest`:

- **Dev:** files (including uncommitted ones) are served locally from `/notes/<repo path>`, and the page reloads when notes are added or removed.
- **Build:** only committed files are listed, and they are linked from GitHub (`raw.githubusercontent.com`, or `media.githubusercontent.com` for Git LFS files), so the notes are not copied into `dist/`. Push new notes before deploying.

Subject names, codes and credits come from `src/content/notes.ts`, where each course is matched to its folder name. Folders that aren't in the curriculum (e.g. `Question Collection`, `_Syllabus`) are still shown as resource collections.

## Configuration (optional, via environment or `Website/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `NOTES_REPO` | `adhikari-arpan/BECE-Vault` | GitHub repo used for production file links |
| `NOTES_BRANCH` | `main` | Branch used for production file links |
| `NOTES_FILE_BASE_URL` | GitHub raw/LFS URLs | Serve files from somewhere else instead |
| `BASE_PATH` | `/` | Set to `/BECE-Vault/` for GitHub Pages project sites |

"Last updated" dates come from `git log`, so CI builds should check out full history (e.g. `fetch-depth: 0` in `actions/checkout`).

## Visit counter

The lifetime visit count (home page, stats section, footer) is stored in a Firebase Realtime Database, which never expires on the free plan. The database rules only allow the counter to go **up by exactly 1**, so it can't be lowered or reset from the browser.

Counters live at `counters/<site>/<counter>` (this site uses `counters/bece-notes/visits`), so the same database can hold counters for other projects too — e.g. `counters/portfolio/visits`. The rules accept any lowercase site/counter name, and every counter can only ever go up by 1.

A visit is counted on a browser's first visit and then once per 30 minutes of use or return (logic in `src/content/visits.ts`). Local `npm run dev` counts into a separate `visits-dev` counter.

One-time setup:

1. Go to https://console.firebase.google.com → **Add project** (Google Analytics not needed).
2. **Build → Realtime Database → Create database** → any location → *Start in locked mode*.
3. Open the **Rules** tab, paste the contents of `database.rules.json`, and **Publish**.
4. Copy the database URL shown at the top of the **Data** tab (e.g. `https://your-project-default-rtdb.firebaseio.com`).
5. Put it in `Website/.env` (see `.env.example`) as `VITE_FIREBASE_DB_URL=...`. For deployed builds, set the same variable in your host / CI environment.

Without the variable the counter is simply hidden.

## Accounts (beta)

Signing in is optional (Google only, through Firebase Authentication); every page stays public. A signed-in
person's profile (name, batch, college, starred subjects) lives at `users/<uid>` in the same database
(`src/content/account.ts`). Member counts for /analytics are anonymous "+1" counters like the visit counters
(`src/content/members.ts`).

One-time setup in the Firebase console:

1. **Build → Authentication → Get started → Sign-in method → Google → Enable** (pick a support email) → Save.
2. **Authentication → Settings → Authorized domains → Add domain**: `notes.arpanadhikari7.com.np`.
3. **Realtime Database → Rules**: keep the `counters` rules as they are and add `users` next to them, inside `"rules"`:

```json
"users": {
  "$uid": {
    ".read": "auth != null && auth.uid === $uid",
    ".write": "auth != null && auth.uid === $uid",
    "name": { ".validate": "newData.isString() && newData.val().length <= 100" },
    "batch": { ".validate": "newData.isNumber() && newData.val() >= 2000 && newData.val() <= 2100" },
    "college": { ".validate": "newData.isString() && newData.val().length <= 20" },
    "collegeOther": { ".validate": "newData.isString() && newData.val().length <= 100" },
    "createdAt": { ".validate": "newData.isNumber()" },
    "lastActiveDay": { ".validate": "newData.isString() && newData.val().length <= 10" },
    "lastActiveMonth": { ".validate": "newData.isString() && newData.val().length <= 7" },
    "countedMonth": { ".validate": "newData.isString() && newData.val().length <= 7" },
    "favorites": {
      "$subject": { ".validate": "newData.isNumber() && $subject.length <= 120" }
    },
    "cgpa": { "$field": { ".validate": "$field.matches(/^(legacy|y2025|custom|mode|batch)$/) && newData.isString() && newData.val().length <= 50000" } },
    "starredFiles": { "$file": { ".validate": "$file.matches(/^[0-9a-f]{8}$/) && newData.isNumber()" } },
    "solved": { "$file": { ".validate": "$file.matches(/^[0-9a-f]{8}$/) && newData.isNumber()" } },
    "sent": { "$id": { "file": { ".validate": "newData.isString() && newData.val().length <= 200" }, "pr": { ".validate": "newData.isString() && newData.val().length <= 300" }, "at": { ".validate": "newData.isNumber()" }, "$other": { ".validate": false } } },
    "recent": { "$file": { ".validate": "$file.matches(/^[0-9a-f]{8}$/) && newData.isNumber()" } },
    "semester": { ".validate": "newData.isString() && newData.val().length <= 4" },
    "semesterCountedMonth": { ".validate": "newData.isString() && newData.val().length <= 7" },
    "$other": { ".validate": false }
  }
}
```

Each person can read and write only their own `users/<uid>`; nobody can list other users.
