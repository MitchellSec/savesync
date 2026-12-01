# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

PC gamers who are not technical. They play on Windows and want their game saves safe before formatting the PC, switching machines or reinstalling a game. They don't know where each game stores its saves and don't want to dig through AppData by hand.

## Product Purpose

SaveSync keeps game saves safe and lets the player restore them on any PC. The player signs in with e-mail and password, registers their games, backs up the save folder, and later restores that copy on another computer with the same account. Success means the player never loses progress after changing or wiping a PC.

## Positioning

Saves seguros em qualquer PC: a per-game backup history tied to the player's SaveSync account, plus a built-in catalog that tells the player exactly where each game keeps its saves.

## Operating Context

- Used in a desktop browser on Windows (Chromium, which can read local folders). A Tauri desktop build exists as a bridge (`window.__TAURI_INTERNALS__`) but the web app is the main surface.
- Typical moments: right before formatting or swapping a PC, after finishing a session, and when setting up a new machine to restore.
- Saves come in as files or folders picked by the user; backups are stored as ZIP (or the single original file).

## Capabilities and Constraints

- Sign-in with e-mail and password is required (Supabase Auth, no e-mail confirmation step; "Manter conectado" keeps the session on the device). Each account has its own local library in the browser; saves from before sign-in move into an account only when the player asks. Games, covers and backups sync to the cloud (Supabase database + storage) so they follow the account across PCs.
- Library of games with covers (catalog cover, or a custom image cropped to 280×420).
- Catalog of ~340 games with verified Windows/Linux save paths and sources (built-in list + Steam gallery + PCGamingWiki data); detects the matching save subfolder inside a folder the user picks.
- Backups: up to 512 files / 64 MB per backup, ZIP with SHA-256 integrity check, per-game retention limit (1–250 active copies), trash with recover/permanent delete.
- Restore is manual: download the ZIP and follow the restore steps shown with the game's save paths.
- `.savesync` file export/import moves a library between browsers.
- Startup section preference; a user-selectable accent color (theme) in Settings.
- Terminology: "jogo", "save", "backup", "cópia", "biblioteca", "lixeira", "restauração".

## Brand Commitments

- Name and logo: SaveSync (gamepad + sync arrows logo, `src/assets/savesync-logo.webp`, icon `public/savesync-icon.png`). Keep both.
- Neon green `#A6FF00` stays the default brand color, even with the accent color picker.
- Interface copy is Brazilian Portuguese only.

## Evidence on Hand

- Real catalog data: `src/data/builtin-catalog.ts`, `src/data/gallery.json` (326 Steam titles), `src/data/windows-saves.json` (sources from PCGamingWiki/SteamDB, Ludusavi manifest license in `public/ludusavi-manifest-license.txt`).
- Cover art: `public/covers/gallery/*.webp`, `src/assets/covers/*.webp`.
- No user counts, testimonials or press exist; do not invent them.

## Product Principles

1. Never lose a save: integrity checks and confirmations come before speed.
2. Tell the player where things are: show exact save paths and the source they came from.
3. Plain language for non-technical players; advanced controls (retention, ZIP details) stay out of the way.
4. Same library on every PC once signed in.
