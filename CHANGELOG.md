# Changelog

What's new in each version of Many Produce, newest first.

## [Unreleased]

## [0.4.5]

### Changed

- If your vault contains a link (symlink) to a file or folder somewhere else on your computer, Many Produce no longer follows it and tells you which one it is. Replace it with the real file or folder. Backups leave these links out and list them.

### Security

- Links inside your vault can't be used to read, change, delete or open files outside it. The shared themes folder has the same protection.
- If you're updating from a version before 0.2.1, the app asks you once to confirm your vault.

## [0.4.4]

### Changed

- Each release page now lists what changed in that version.
- Every change to the code now goes through extra automatic checks for mistakes.

### Fixed

- Cmd/Ctrl+N only adds something on the screen you're on. Before, screens you opened later acted on it too, and Budget saved a blank "New line" each time you opened it.
- New income: switching the category from a donation to ticket sales no longer leaves "Deposited to" on your sponsor's fund, and switching back works too. An account you typed yourself is kept.
- Draft from template: one person's flat fee no longer stays filled in when you pick someone else or switch to a venue agreement. A fee you typed yourself is kept.
- Linux: a workaround for the blank or flickering window on computers with NVIDIA graphics. The README explains how to turn it off.

### Security

- Updated the CSV reader, so a specially made file can't freeze the app when you import it.

## [0.4.3] - 2026-12-15

### Changed

- New app icon, drawn to match Many Write and Many Apply.
- Phone quick add no longer needs a Google API key. Setup makes a "Many Produce phone" folder that you move into your vault once. Phones that are already set up keep working.

## [0.4.2] - 2026-12-02

### Added

- Phone quick add shows when your computer last updated it, with a "Check again" button.

### Fixed

- Projects, budgets and links now reach the phone when your vault is in Google Drive. Before, the phone sometimes couldn't see the file the desktop app saved.
- If the phone's copy of your data goes missing, it makes a new one. Problems reading it are shown instead of ignored.

## [0.4.1] - 2026-12-02

### Added

- A Budget tab in phone quick add: totals, spending and income bars, and every budget line, for one project or all of them.
- Phone setup shows each step as it happens, and has a "Start over" link if something hangs.
- A second way to set up the phone if you can't choose your vault folder.

### Changed

- The phone page always uses the light theme.

### Fixed

- The phone's folder chooser closes after you pick a folder.

### Security

- "Open" only opens documents, images, audio, video and text files, never programs or scripts.
- Exported CSV files can't run formulas when you open them in a spreadsheet. Files in your vault are unchanged.
- The phone page won't load inside another website.
- Updated two libraries that could hang on a damaged file.

## [0.4.0] - 2026-12-02

### Added

- Export a budget as an Excel workbook with live totals, a printable page or PDF, a plain CSV, Many Apply's format or a full backup CSV. Works for one project or all of them.
- Phone quick add: a web page for your phone to add income, expenses, links and to-dos. They're saved to your vault through your own Google Drive.

### Changed

- Bookkeeping is now called Money, with Budget, Transactions and Payments inside it.
- The sidebar lists the pages of the section you're in, so they're one click away.

## [0.3.0] - 2026-11-28

### Added

- A quick hub on the Dashboard: a to-do list, and saved links you can search.
- Dashboard to-dos sync to Todoist, if you use it.
- Todoist can put everything in one project you pick, with a section for each show. Changing this moves your tasks instead of copying them.

## [0.2.1] - 2026-11-27

### Fixed

- Buttons no longer get cut off in narrow windows, and wide tables scroll.
- Deleting a synced project in Todoist no longer marks all of its items as done.
- A new receipt no longer replaces an older one with the same name.
- If a file can't be read, the message names the file.
- A crash shows a message instead of a blank window.

### Security

- The app's window can't connect to the internet. Only the optional Todoist sync can, and only to Todoist.
- The vault, imported files and exports are chosen in your computer's own file windows, so the app can't pick a location by itself.
- Only web and email links can be opened from the app.

## [0.2.0] - 2026-11-27

### Added

- Import CSV files for collaborators, venues, budgets, payments, schedules, shopping lists and equipment. Each import has a preview, skips duplicates and can be undone. Blank templates are included.
- Importing transactions can also bring in type, payee, project, money source, tags and notes.
- A "Buy me a coffee" link in the sidebar and Settings, and a reminder now and then that you can turn off for good.

## [0.1.0] - 2026-11-26

The first version.

### Added

- A vault of plain markdown and CSV files on your own computer, with a trash folder instead of permanent deletes.
- Projects, plus Company overhead for costs that don't belong to one show.
- Income and expenses, with splits across projects, receipts and automatic fiscal sponsor fees.
- Budgets that move to and from Many Apply, and payments that become expenses when you tick them paid.
- A Dashboard with a cash flow forecast and low balance warnings.
- Collaborators and venues.
- Paperwork: contracts, W-9 and 1099 tracking, missing document warnings, agreement templates and a year-end packet.
- Schedule: calendar, availability, scenes and timeline, with call sheets and calendar file export.
- Shopping lists with reimbursements, and an equipment log with check-out and check-in.
- Campaigns, and letter templates.
- Funder reports, house reports, venue settlements and daily reports.
- A stripboard for film that imports Final Draft and Fountain files, and a tracker for rights and clearances.
- Optional Todoist sync, backup, and export everything to CSV.
- Light, dark and pink themes, and a theme builder that checks contrast and shares themes with Many Write.
