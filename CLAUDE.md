# Many Produce

A free desktop app for independent producers: projects, money, schedule, paperwork, supplies, outreach and reports for a show. Everything is saved as plain files in a folder the user picks (the "vault"). It's the sibling of Many Write (writing) and Many Apply (grants).

Tauri 2 (Rust) shell, React + TypeScript + Vite front end, zustand for state.

## Layout

```
src/
  lib/          all the logic: file formats, ledger, budget, payments, reports, CSV. No React in here.
  lib/types.ts  the data types and default settings
  lib/vault.ts  reads and writes the vault files
  lib/fs/       one file interface, two backends: Tauri (desktop) and in-memory (browser demo)
  lib/themes.ts, lib/themeStore.ts   built-in themes, theme format, contrast checks
  components/   sidebar, header, drawer, command palette, CSV import, shared bits (bits.tsx)
  screens/      one file per screen
  mobile/       phone quick add, a separate web page (mobile.html) hosted on GitHub Pages
  store.ts      app state and every action that saves
  styles/app.css   design tokens (CSS variables) and all desktop styles
src-tauri/src/lib.rs   Rust commands: file access limited to the vault, dialogs, themes, Todoist
src-tauri/src/access.rs   which folders and files the app may touch. Every path goes through resolve()
src-tauri/src/linux_graphics.rs   blank window workaround for NVIDIA on Linux; runs before anything else
scripts/        release-notes.mjs, used by the release workflow
tests/          vitest unit tests; Rust tests sit at the bottom of lib.rs
docs/FILE-FORMATS.md   every file in the vault. Update it when a format changes.
docs/phone-quick-add.md   how the phone page works and is hosted
```

## Commands

Needs Node 22 (what CI uses) and, for the desktop app, Rust plus the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). On Linux also `libdbus-1-dev`.

```bash
npm ci                   # install
npm run tauri dev        # run the desktop app
npm run dev              # run the browser demo at localhost:1420, no Rust needed
npm run lint             # ESLint, fails on warnings too
npm run typecheck        # check types
npm test                 # unit tests
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings   # Rust lint
cargo test --manifest-path src-tauri/Cargo.toml   # Rust tests (Clippy and tests need a dist/ folder: run the build first)
npm run build            # type check and build the front end
npm run phone:build      # build the phone page
npm run tauri build      # build installers for this computer
```

## Rules

- **Local first.** Everything works offline. No AI features, accounts, cloud services or tracking. Todoist sync is optional. So is phone quick add, which uses the person's own Google Drive.
- **User files are plain markdown, CSV and JSON.** Never lose or silently overwrite one. Back up before any migration. Deletes go to `.manyproduce/trash/`. Keep frontmatter keys the app doesn't know.
- **One shared design.** Many Write, Many Apply and Many Produce look alike. Reuse the existing components, fonts, colors and themes. Ask before adding new ones.
- **Must work on Mac, Windows and Linux.**
- **Read the existing code before adding anything**, and extend what's there.
- **One branch and one pull request per task.** Run lint, Clippy and all tests before saying it's done.
- **Don't turn a lint rule off for the whole repo.** If one line needs an exception, disable it there and say why.
- **Add a line to `CHANGELOG.md` in every pull request**, under "Unreleased", written for users.
- **If a request conflicts with these rules or is unclear, ask first.**

## Good to know

- File access is enforced in Rust. The web side only sends vault-relative paths; anything outside the vault goes through a dialog opened from Rust. Use `resolve()` in `access.rs` for every path, including temporary files: it also blocks links that lead outside.
- The web view can't reach the network (see `csp` in `tauri.conf.json`). Todoist calls are made from Rust.
- Themes are shared through the `Many Apps/themes` folder, and the format is a superset of Many Write's. Don't break either.
- Budget CSVs share their first seven columns with Many Apply. Keep them the same.

## Releasing

1. Set the new version in `package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` and `src-tauri/tauri.conf.json`.
2. In `CHANGELOG.md`, rename "Unreleased" to `## [x.y.z] - YYYY-MM-DD` and add a new empty "Unreleased" above it.
3. The owner pushes the `vx.y.z` tag. The release workflow builds the installers and uses that changelog section as the notes. It stops if the section is missing.
