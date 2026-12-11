# Batch Rename Planner

A static, offline tool for planning a batch file rename. Drop a folder (or paste a
filename list), define a rule using tokens like `{date}`, `{client}`, `{seq}`, plus an
optional find/replace, and see a full before/after table with collision warnings.

It exports the plan as a shell script, a PowerShell script, or a CSV. **The tool never
touches your files** — you review the plan and run the exported script yourself.

## What it does

- Reads filenames from a dropped folder, a folder picker, or a pasted list.
- Builds new names from a pattern with tokens: `{date}`, `{client}`, `{seq}`, `{name}`, `{ext}`.
- Applies an optional find/replace on the original base name before tokens are expanded.
- Optionally keeps the original extension.
- Shows a full before/after table with per-row status.
- Warns on collisions (two files mapping to the same name) and empty target names, and
  blocks export until those are resolved.
- Exports a shell script, a PowerShell script, or a CSV plan.

## How to run

Open `index.html` directly in a browser (double-click it). No server, no build step, no
network access required. Everything runs from the file system.

## How to test

```
node tests/logic.test.js
```

Uses only Node's built-in `assert`. Prints `ok - N checks passed` and exits non-zero on
failure.

## Limits

- Only the file's base name is renamed; directories and paths are not handled.
- The folder picker and drag-and-drop read filenames only, not file contents.
- Collision detection is exact-string matching on the target name; it does not detect
  case-insensitive filesystem collisions (e.g. macOS/Windows).
- The exported scripts assume the files are in the current working directory and use
  `mv` / `Rename-Item`; they do not create directories or handle subfolders.
- No undo. Review the exported script before running it.
- Sequence numbers are assigned in the order files appear in the list; reorder the list
  before exporting if you need a different order.
