# 🚑 GitSOS

### The Git emergency room.

**Committed to the wrong branch? Deleted something precious? Merge exploded?
Don't panic and don't type random commands — pick the disaster, or paste the
error, and follow a calm, safe rescue plan.**

![GitSOS preview](assets/preview.svg)

![Version](https://img.shields.io/badge/version-1.0.0-e5484d)
![Plans](https://img.shields.io/badge/rescue%20plans-16-5b8cff)
![Privacy](https://img.shields.io/badge/privacy-100%25%20local-3dd68c)
![License](https://img.shields.io/badge/license-GPL--3.0-blue)

**▶️ Live demo:** https://moro06-x.github.io/gitsos/

---

## Why GitSOS?

Every programmer has lived the stomach-drop moment: a rejected push, a deleted
branch, a secret committed by accident. The usual fix is frantic Googling and
copy-pasting commands you half-understand — which often makes it worse.

GitSOS turns that moment into a procedure:

- 🩺 **Paste your terminal error** — common Git errors are pattern-matched and
  routed straight to the right rescue plan
- 🚑 **16 rescue plans** across 6 disaster categories: commits, branches,
  merge & rebase, push & pull, lost work, secrets & files
- 🛟 **Safety backup first** — almost every plan starts by pinning your current
  state to a `backup-before-rescue` branch, so the rescue itself is reversible
- ✅ **Checkable steps** with copyable commands that fill in *your* branch, file,
  and commit hash live
- ⚠️ **Danger warnings** before anything destructive (`--force`, `--hard`, `-D`,
  history rewrites), plus a verify step and an escape hatch on every plan
- 🌙 Dark emergency-room aesthetic, mobile responsive, works offline

Covered disasters include: wrong-branch commits, undoing/amending commits,
deleted branches, detached HEAD, merge conflicts, stuck rebases, rejected
pushes, force-push damage, diverged branches, lost stashes, vanished commits,
committed secrets, oversized files, and authentication failures.

## Privacy — local only

GitSOS is a static site with **no server, no account, no tracking, and no
network calls**. The error text you paste and the branch/file/hash values you
type never leave your browser. There are no API keys and no external
dependencies — it works fully offline once loaded.

## Run it locally

No build step. Clone and open, or serve the folder:

```bash
git clone https://github.com/Moro06-x/gitsos.git
cd gitsos
# then either open index.html directly, or:
python3 -m http.server 8000
# and visit http://localhost:8000
```

## Deploy on GitHub Pages

1. Push this repo to GitHub.
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select
   `main` and `/ (root)`, and save.
4. Your site goes live at `https://<your-username>.github.io/gitsos/`
   (for this repo: https://moro06-x.github.io/gitsos/).

A ready-made GitHub Actions workflow is also included at
`.github/workflows/pages.yml` if you prefer deploying via Actions
(Settings → Pages → Source: **GitHub Actions**).

## Project structure

```
gitsos/
├── index.html          # page structure
├── styles.css          # dark emergency-room theme
├── app.js              # rescue plans, error diagnosis, UI logic
├── assets/
│   └── preview.svg     # banner artwork
└── .github/workflows/
    └── pages.yml       # optional GitHub Pages deploy
```

## Contributing

Issues and pull requests welcome — especially new rescue plans. A plan is just
an object in the `PLANS` array in `app.js`: give it a category, a plain-English
summary, ordered steps (with `{branch}`, `{other}`, `{file}`, `{hash}`
placeholders in commands), warnings on destructive steps, and an escape hatch.
If it starts with the shared `SAFETY` step, even better.

New error patterns for the diagnosis box go in `ERROR_PATTERNS` in the same file.

## Disclaimer

GitSOS gives general guidance for common Git situations. Destructive commands
are flagged, but you are responsible for reviewing every command before running
it — especially anything involving `--force`, `--hard`, or history rewriting.
When in doubt, make the backup branch first.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).
