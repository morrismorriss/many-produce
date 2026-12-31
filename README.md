# Many Produce

A free desktop app for independent producers, self-producing artists and small companies to run a production in one place: the people, the spaces, the money.

It's the third sibling after Many Write (the writing) and Many Apply (the grants), with the same markdown-folder approach.

- **$0 to build, $0 to use.** No servers, accounts or cloud costs.
- **Local-first.** Everything lives in a folder on your computer (the "vault") as plain markdown and CSV files you own. Edit them in Obsidian or a text editor if you like.
- **No AI features.** Everything is manual, plus simple math. The code was written with Claude Code and OpenHands.
- **Works offline.**
- **Not accounting software and not tax advice.** It keeps tidy records you can hand to a fiscal sponsor, funder or accountant.

## What works in this build

This build covers all 10 build phases in the spec. To keep the sidebar short (9 items), related screens are tabs in the header, and the open section's pages are also listed under it in the sidebar: **Contacts** (Collaborators · Venues), **Money** (Budget · Transactions · Payments), **Supplies** (Shopping list · Equipment log) and **Outreach** (Campaigns · Templates). **Schedule** has Calendar · Availability · Scenes · Timeline (plus Stripboard for film), and **Paperwork** has Documents · Missing · W-9s · 1099s · My tax documents · Clearances.

| Screen | What it does |
| --- | --- |
| **Project switcher** | All projects · each project · Company overhead · New project. Filters every screen and is remembered. |
| **Dashboard** | Cash on hand, still to pay, income raised vs. goal, overdue payments and missing W-9s. A 6/12/26-week **cash flow forecast** with money in/out bars, a running balance line and a "Confirmed only" vs. "Including likely" toggle. **Low-point warnings** (e.g. "Fractured Atlas fund −$420. Venue deposit is due before the crowdfunding payout"), with quick fixes: move a due date or expect income sooner. Lists unscheduled budget lines, with one click to schedule each. Also shows needs attention, this week and a budget snapshot. CSV export. A **quick hub** at the top keeps a to-do list (with optional due dates, per project or general) and your go-to links (Canva, the fundraising page, the shared drive), grouped and searchable: type to find one, Enter to open it. |
| **Money → Transactions** | **Import CSV** from a bank, card, PayPal or Venmo export or a spreadsheet: match the columns (one signed amount, or separate in and out columns), preview, skip duplicates, and undo. **+ Income / + Expense** inline form, categories, tags, money sources, receipts, and **splits across projects** by percentage. **Automatic fiscal-sponsor fees** (e.g. Fractured Atlas 8%) that stay in step when you edit or delete the income. Shows a gentle note when ticket sales are routed through a sponsor. Filters, CSV export, and delete with undo. |
| **Money → Budget** | Expense lines with paid-to-date pulled from the ledger by category. Income sources with raised vs. goal **net of the sponsor fee**, expected date and confidence. Inline editing. **Export budget** (top right) saves an **Excel workbook** (one sheet per project, live totals), a **printable page / PDF** for funders, a plain CSV, Many Apply's budget format, or a full backup CSV. Works for one project or all of them. Import accepts **Many Apply's budget CSV format**. |
| **Money → Payments** | Grouped as Overdue · Next 30 days · Later · Paid. **Ticking one paid creates the ledger entry** with project and category filled in; unticking removes it. Supports splits and `.ics` calendar export. |
| **Schedule** | **Calendar:** rehearsals, read-throughs, fittings, design meetings, tech, dress, performances, shoots and strike, one week at a time. Choosing scenes calls the right people. Warnings appear when someone is called during a conflict, when a space is double-booked across projects, or when someone goes over a weekly hours limit you set. You can print a call sheet or the week's schedule, and export an `.ics` file for everyone or one person's calls only. **Availability:** **import everyone's availability from a CSV**, either a grid with names down the side and dates across (cells like `x`, `busy`, `after 6pm`, `2–5pm`) or one row per conflict. Names are matched to collaborators, new people can be added, re-imports replace older conflicts, and it can be undone. A people × dates grid shows conflicts, best dates for everyone or for one scene's cast (with one click to schedule), and hours called per person, with a one-click payment for hourly rates. You can also print a conflicts form to send round. **Scenes:** paste a scene list to get a scenes × characters grid, plus a cast list that maps characters to people. **Stripboard** (film projects, or any project that turns it on): breakdown sheets per scene, with slugline, pages in eighths, cast and tagged elements (extras, props, wardrobe, set dressing, vehicles, animals, effects, makeup, sound/music, equipment). Props and wardrobe go to the Shopping list in one click, gear you already have goes to the Equipment log, and music, artwork and locations go to Clearances. **Import** from Final Draft (`.fdx`) or a Fountain / Many Write screenplay. The board shows colored strips (with text, never color alone) that you drag between shoot days or move with `[` / `]`. Each day shows pages and estimated time. You can group unscheduled strips by location, cast, day/night or int/ext. Warnings flag cast conflicts and days over the page limit. **Day out of days** (start, work, hold, finish) has CSV export. **Send shoot days to Schedule** turns them into events with call sheets. Also prints the stripboard, a one-line schedule and breakdown sheets. **Timeline:** a checklist by week or a timeline by department. Tasks can be set relative to key dates ("Opening − 8 weeks") and move when opening moves, with a preview before you save. Milestones from Payments, Paperwork and the Schedule appear automatically. Starter templates: Staged reading, Fringe / bar show, Full production and Closing checklist; save any project's timeline as a template. |
| **Supplies → Shopping list** | Everything a show needs to buy, rent or borrow. Each item has where to get it, department, project, **buyer** (Producer, a designer, someone else or unassigned, shown as colored pills, with filter chips), need-by date, estimated cost, and **money** (Producer card, Reimburse, In-kind, Paid by venue, or a sponsor fund). Items bought by anyone but you default to Reimburse. Ticking "got it" on something you paid for adds it to Transactions. **Reimburse…** creates a payment to the buyer (or marks them paid back now), which lands in Transactions under the department's category. A summary shows the estimated total and how much you still owe back. **Share a buyer's list** gives a designer just their items to copy, save or print. Open items show up in the cash forecast and on the Dashboard, and bought gear can move into the Equipment log. |
| **Supplies → Equipment log** | Gear, props, costumes, keys and anything borrowed or rented: category, owner (you, a collaborator, a venue or a rental house), serial, replacement value and condition. **Check out** and **check in** take two clicks, from the item or from a person's drawer, with condition notes and history. Views: by item, by person, overdue, and **rentals** grouped by order, with pickup, return-by, cost and a deposit tracked until it comes back, plus a late or damage fee becomes a payment. Warnings cover overdue returns, rentals due back within 2 days, deposits still out, and anything still checked out after a project closes. Prints a sign-out sheet and a gear list. |
| **Outreach → Campaigns** | A board for marketing and fundraising: Ideas · Drafting · Scheduled · Done. Drag cards between columns, or focus a card and press `[` / `]`. Cards show type, project, channel, date and, once done, the result (e.g. "14 gifts · $780"). A **goal tracker** at the top shows the active crowdfunding goal: raised vs. goal from the ledger, donors, end date and the next push. Shows asks sent and how many responded, posts this month, and money raised. Each campaign links to the template it used and to the transactions it brought in, so results fill in themselves (or count donations to the project between its dates). A note appears when the project's fiscal sponsor reviews solicitations. |
| **Outreach → Templates** | Ask letters, calls to action, thank-yous and requests, plus the agreement templates Paperwork drafts from. The preview shows fill-in fields as chips, the subject line and the body, with a **Needs fiscal sponsor review** badge on solicitations. **Fill for a contact** fills in a collaborator and project; you type any other fields (like [Amount] or [Link]), then copy it or open it in your email app. Also Copy, Edit, **Edit in Many Write** (opens the .md file in your default markdown app), Add to Campaigns, Duplicate and Delete. |
| **Contacts → Collaborators** | Table with role filters. The drawer shows roles, contact details, rate, W-9 status, **paid to date** from the ledger, projects, what they're buying and are owed back, what gear they're holding, their paperwork, and a "Schedule payment" button. |
| **Contacts → Venues** | Card grid with status counts. The drawer shows the deposit schedule, linked from Payments. |
| **Paperwork** | **Clearances** tab: every right and permission (music sync and master, script rights, artwork, logos, footage, locations, talent, minors, fonts) with scenes, rights holder, scope (festival, streaming, live, archive, social, broadcast, theatrical), territory, term, fee (to Payments), status, and a link to the signed release in Paperwork. A per-scene view shows what's fully cleared. Warnings cover anything not cleared 4 weeks before opening, denials, and cleared items whose scope doesn't cover where the project will be shown. Exports a music cue sheet. Every contract and tax document in one place, each with its type, project, the people and venues it involves, its status (Needed → Drafted → Sent → Signed by them → Fully signed) and dates. Every uploaded file is kept as a version (v1 sent, v2 signed). A **Missing** list flags a confirmed collaborator with no signed agreement, anyone paid with no W-9, a booked venue with no rental agreement or COI, a project with a sponsor but no sponsorship agreement, and anything expiring within 30 days. It also appears on the Dashboard and in each person's and venue's drawer. **Draft from template** fills an agreement from the person, venue and project, saves it as markdown you can edit, and prints or saves it as a PDF; its **fee schedule creates the payments**. A **W-9 tracker** shows on file or not, when it arrived, and a copyable request; it never reads taxpayer ID numbers. The **1099 tracker** totals what you paid each payee per year, with a threshold you set, and has CSV export. A one-click **year-end packet** zips the year's ledger, category totals, 1099 list, receipts and tax documents for your accountant. |
| **Reports** | **Sponsor & funder reports:** pick who it's for (Fractured Atlas, Producer Hub, or another funder with name and grant number), which projects, the dates, and which sections to include: income by source, expenses by category, budget vs. actual, restricted funds (what's been spent against each restricted gift and what's left), sponsor fees, producer notes (markdown) and the receipts appendix. A live page preview includes attendance from house reports in the same dates. Export as PDF (print), CSV or `.md`, plus a **receipts appendix PDF** that merges every receipt in the period in date order (PDF, PNG and JPG files), built on your computer. "Save as sent" keeps a snapshot of the numbers, and any settings can be saved as a report template (e.g. "Fractured Atlas quarterly"). **House reports:** a quick form after each show with tickets by type, comps (who and why), walk-ups, no-shows, attendance, gross, platform fees, net, bar sales and notes. Ticket numbers can be imported from a ticketing CSV by matching columns. A **run summary** shows attendance, % of capacity, revenue by ticket type, average ticket, best and worst nights, and a chart. **Venue settlement:** uses deal terms saved on the venue (flat rental, door split, guarantee vs. percentage, bar minimum, extra fees, whether the venue holds the box office) to work out what's owed either way for a night or the run, minus deposits paid. Prints a settlement sheet with signature lines; confirming adds the payment or the expected income. **Daily reports:** one per work day, started from the Schedule (who was called and when, planned scenes). Fill in actual times, meal, wrap, late or absent, scenes done or moved with page counts, setups and takes, gear used, incidents, damage and department notes. Works out hours per person (minus meals), pages vs. planned, and time over. One click makes the follow-ups: timeline tasks for moved scenes and incidents, plus draft overtime payments for hourly people. Prints or copies as text for the company. Missing house and daily reports show on the Dashboard. |
| **Settings** | **Backup** (zips the whole vault, receipts and signed PDFs included) and **export everything to CSV**. **Todoist** (optional, desktop app): your token is kept in the OS keychain, never in the vault. Pick one Todoist project for everything (or make a new one), and each show gets its own section in it. Or give each show its own Todoist project, inside a parent you choose, with sections for To do, Payments, Paperwork, Timeline, Shopping, Campaigns and Reports. Changing this later moves the existing tasks instead of duplicating them. Toggles control what syncs: your Dashboard to-do list (general to-dos go to Company overhead), timeline tasks you own, payment due dates, paperwork follow-ups, things you're buying, campaign dates and missing house reports. It syncs on open and every 15 minutes. Edits made in the app win. Completing a task in Todoist marks it done here; a payment asks you to confirm the amount first. Offline changes go out on the next sync. Turning sync off leaves Todoist alone, or can delete the tasks it made. **Theme builder:** start from any theme and pick the background, surface, text, muted text, primary and secondary accents, success / warning / danger, the project tag palette, heading and body fonts (six bundled free fonts, so it works offline), text size, density (comfortable or compact) and corner roundness, with a live preview of a real screen. A **contrast check** flags any text below 4.5:1 (on the background, on surfaces, on buttons and on project tags) and offers the nearest shade that passes, or Fix all. Themes are small JSON files in a shared folder. Themes made in Many Write show up here, and themes saved here are copied into Many Write's themes folder (the file format is a superset of Many Write's), so they work in both. Export and import a theme to share it, or follow system light/dark. Also in Settings: vault, your name and company (used in templates), currency, money sources with opening balances, low-balance cushion, fiscal sponsors and fee rates, categories and tags. |

Also included: the Cmd/Ctrl+K command palette (jumps to any screen, project, person, venue, entry or payment), Cmd/Ctrl+N for a new item, Cmd/Ctrl+\ to toggle the sidebar and Cmd/Ctrl+. to close the drawer. Changes save automatically, deletes can be undone, and nothing is hard-deleted: deleted files go to `.manyproduce/trash/`. The desktop app watches the vault folder, so edits made in other apps show up straight away.

Everything in the spec's ten build phases is built.

### Phone quick add

A small web page for your phone: sign in with Google, then add income and expenses to the ledger, check the budget overview, see and add links (with their notes), and add or tick off to-dos. Keep your vault in Google Drive and everything you add lands in it; the desktop app picks it up within a minute. There's no server and no Many Produce account, and the page can only see the folder you choose. See [docs/phone-quick-add.md](docs/phone-quick-add.md) for how to use and host it (`npm run phone:dev` / `npm run phone:build`).

### Importing from spreadsheets

Every list has an **Import CSV** button: Collaborators (including Google Contacts and Outlook exports), Venues, Ledger, Budget, Payments, Schedule, Shopping list and Equipment log. The dialog matches the file's columns to the app's fields (you can change any of them), shows a preview, and skips rows that are already there, or updates them if you tick the box. Each import can be undone right after. Paid payments can be added to Transactions, matching expenses that are already there instead of doubling them. Schedule and shopping imports match names to collaborators and venues and can add new people. Every dialog can download a blank template CSV.

Many Produce is free. If it helps, you can [buy me a coffee](https://buymeacoffee.com/morriss). The app has the same link in the sidebar and in Settings, and after a few launches it asks once. "Maybe later" waits two months, and "Don't ask again" stops it for good.

## Roadmap (build phases from the spec)

1. ✅ Vault and file formats, projects and the project switcher, Bookkeeping ledger with + Income / + Expense and tags
2. ✅ Budget and Payments (tick paid → ledger), automatic sponsor fees, splits
3. ✅ Dashboard with the cash flow forecast
4. ✅ Collaborators and Venues with drawers, Paperwork and tax documents
5. ✅ Schedule builder and Timeline (one Schedule screen), with CSV availability import
6. ✅ Shopping list with buyer tags and reimbursements, and the Equipment log
7. ✅ Campaigns and Templates
8. ✅ Report builder, house reports, venue settlement, daily reports and PDF export
9. ✅ Stripboard (a tab on Schedule) and Clearances (a tab on Paperwork)
10. ✅ Todoist sync, CSV import/export, backup, packaging, GitHub Releases

Not built yet: photos on Equipment log items (condition is a text note for now), and the option to keep `paperwork/tax/` outside the vault (for example in an encrypted disk image).

## Running it

You need Node 20+ and, for the desktop app, Rust plus the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/). On Linux, the keychain also needs `libdbus-1-dev`.

```bash
npm install
```

Desktop app (opens a real folder on disk):

```bash
npm run tauri dev
```

Browser demo (no Rust needed; data stays in the browser's storage):

```bash
npm run dev
```

Tests and type checks:

```bash
npm test && npm run typecheck
```

Build installers for your platform:

```bash
npm run tauri build
```

Push a `v*` tag to build unsigned Mac, Windows and Linux installers on GitHub Actions. They're attached to a draft release, with that version's section of [CHANGELOG.md](CHANGELOG.md) as the notes.

### Installing an unsigned build

- **Mac:** right-click the app, choose **Open**, then confirm. You only need to do this the first time.
- **Windows:** if SmartScreen appears, click **More info**, then **Run anyway**.
- **Linux:** use the `.AppImage` (mark it executable), the `.deb` or the `.rpm`.

### Blank window on Linux?

On some Linux computers, mostly with NVIDIA graphics, apps like this one open to a blank or flickering window. When Many Produce finds NVIDIA's driver, it turns on two workarounds by itself: `__NV_DISABLE_EXPLICIT_SYNC=1` and `WEBKIT_DISABLE_DMABUF_RENDERER=1`. The second one makes drawing a little slower. If you've set either one yourself, your value is kept.

**To turn the workarounds off,** start the app from a terminal with both set to `0`:

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=0 __NV_DISABLE_EXPLICIT_SYNC=0 many-produce
```

**Still blank, or no NVIDIA graphics?** Turn the main one on yourself:

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 many-produce
```

With the AppImage, use its file name instead of `many-produce`, like `./Many.Produce_0.4.3_amd64.AppImage`. Tauri's [Linux graphics page](https://v2.tauri.app/develop/debug/linux-graphics/) has more to try.

## How it's built

- **Tauri 2** desktop shell. The Rust side (`src-tauri/src/lib.rs`) only exposes a few file commands, scoped to the vault folder you picked.
- **React + TypeScript + Vite** front end. Charts use Recharts. Fonts (Hauora Sans and EB Garamond, as in Many Apply, plus the theme builder's extras) are bundled, so everything works offline.
- All the money logic is plain TypeScript in `src/lib/`, with unit tests in `tests/`. `docs/FILE-FORMATS.md` describes every file.

```
src/
  lib/          vault format, money logic (ledger + sponsor fees, budget, payments, forecast), CSV/frontmatter
  lib/fs/       one filesystem interface, with Tauri and in-memory (browser preview) backends
  components/   sidebar, header, command palette, drawer, inline editors
  screens/      one file per screen
  store.ts      app state (zustand)
src-tauri/      Rust shell: vault-scoped file commands, folder watcher, opening files
tests/          unit tests (vitest)
```

The layout, file conventions and tooling match Many Apply's, so the two codebases feel the same to work in. Budget CSVs use Many Apply's columns and its `Expense / Income / In-kind` types, and totals rows from its export are skipped on import. Unknown frontmatter keys are kept on save, and the app watches the vault folder, so edits made in Obsidian or a text editor show up straight away.

## License

MIT
