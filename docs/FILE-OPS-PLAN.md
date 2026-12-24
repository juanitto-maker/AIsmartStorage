# Plan: real file operations

**Status: not built.** Today the app only shows a preview of a new structure. It
moves, renames and deletes nothing.

This page is the design for doing it safely. It has to be tried on a real phone
before anyone relies on it.

## Where things stand

- Android scans six folders (Download, Documents, Pictures, DCIM, Music, Movies)
  with Capacitor Filesystem.
- `generateOrganizationPlan` (`src/utils/organizer.ts`) lists the moves. Nothing
  runs them.
- Desktop (Tauri): `apply_plan` and `undo_batch` return a "not built" error.
  `move_file`, `create_folder` and `list_files` accept any path and are not
  called by the interface.
- History saved by older versions records moves that never happened. **Never
  replay it.**

## Rules

1. Only inside a root folder the user chose.
2. Never overwrite. On a name clash add ` (1)`, ` (2)`.
3. Never delete a user file. Undo may remove an empty folder the app created.
4. Write the journal first, then move.
5. Confirm with counts before moving ("Move 143 files into 6 folders?"), with
   progress and a stop button. Use the app's own sheet, never a native dialog.

## One interface

```ts
interface FileOps {
  pickRoot(): Promise<Root | null>;
  list(root: Root, dir: string): Promise<Entry[]>;
  stat(root: Root, path: string): Promise<Entry | null>;
  mkdir(root: Root, dir: string): Promise<void>;
  /** Must fail when `to` already exists. */
  move(root: Root, from: string, to: string): Promise<void>;
}
```

Paths are relative to the root. One validator, used by every implementation and
covered by tests, rejects absolute paths, `..`, empty segments, NUL bytes and
anything that resolves outside the root (symbolic links included).

Implementations: `CapacitorFileOps` (Android), `TauriFileOps` (desktop) and
`MemoryFileOps` (tests and the web demo).

## Android

- `Filesystem.mkdir({ recursive: true })` and `Filesystem.rename`, inside the
  chosen root.
- Do not trust `rename` to refuse an existing target: `stat` it right before.
- Choosing the root needs a decision first, because Capacitor Filesystem has no
  folder picker:
  - **All files access** (`MANAGE_EXTERNAL_STORAGE`, already in the manifest).
    The user turns it on in Android settings and the app offers its own folder
    list. Shortest path, but Google Play restricts this permission.
  - **Storage Access Framework**: the system folder picker and
    `DocumentsContract.moveDocument` through a small native plugin. Accepted by
    Play, more native code.
- Try it on a throw-away folder first.

## Desktop (Tauri)

- Folder picker through the dialog plugin.
- A Rust `apply_moves(root, moves)` command: `canonicalize` both ends and require
  `starts_with(root)`.
- `std::fs::rename` replaces an existing file, so use a move that does not (hard
  link then remove, or check then rename).
- Take the generic `move_file`, `create_folder` and `list_files` commands out of
  the invoke handler, and add a capabilities file.

## Journal (the real undo)

A new IndexedDB store, `journal` (database version 2). One record per move,
written as `planned` before the move and set to `done` after it:

```ts
{ batchId, seq, from, to, size, mtime, state: 'planned' | 'done' | 'undone' | 'failed' }
```

- After a crash, look at which side of each `planned` record exists and repair
  its state.
- Undo walks the `done` records of a batch in reverse. Skip and report a file
  that changed since (size or time) or whose old place is taken. Never overwrite.
- Do not use the old `history` store.

## Size of the work

**Large**, in four steps. Steps 1 and 2 give a working Android app.

| Step | What | Size |
|---|---|---|
| 1 | Interface, path validator, plan check, journal, `MemoryFileOps`, unit tests | Medium |
| 2 | Android: implementation, root choice, confirm sheet, progress, stop, undo, phone tests | Large |
| 3 | Desktop: make the app build, Rust commands, picker, capabilities (needs a computer to try) | Medium |
| 4 | Re-scan after apply and undo, error report, README | Small |

Roughly 900 to 1,200 lines including tests; the Storage Access Framework option
adds a native plugin on top.

## Done when (on a phone)

1. A test folder with clashing names: apply, then check in the Files app that the
   files moved and nothing was overwritten.
2. Close and reopen the app, undo: every file is back.
3. Kill the app in the middle of a run: the next start says what moved, and undo
   works.
