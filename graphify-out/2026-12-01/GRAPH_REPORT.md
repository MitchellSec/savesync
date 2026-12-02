# Graph Report - SaveSync  (2026-12-01)

## Corpus Check
- 55 files · ~42,570 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 2, .woff2 2, .example 1)

## Summary
- 488 nodes · 1114 edges · 24 communities (22 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.85)
- Token cost: 92,058 input · 0 output

## Graph Freshness
- Built from commit: `c2c0265f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backups e Histórico
- GamePage.tsx
- Nuvem Supabase
- Shell do App
- Produto e Página
- Transferência .savesync
- Dependências npm
- Fundo Animado
- Config TypeScript
- Design System: SaveSync
- Deploy Vercel
- Cor de Destaque
- Service Worker PWA
- Library.tsx
- CatalogSavePaths.tsx
- db.ts
- types.d.ts
- BackupHistory.tsx
- catalog.ts
- BarcodeWordmark
- DataField
- CoverPicker
- BackupMeta
- CatalogGame

## God Nodes (most connected - your core abstractions)
1. `react` - 29 edges
2. `withStore()` - 29 edges
3. `Library()` - 27 edges
4. `MainApp()` - 24 edges
5. `runSync()` - 20 edges
6. `lucide-react` - 19 edges
7. `AuthForm()` - 18 edges
8. `backupErrorMessage()` - 17 edges
9. `GamePage()` - 16 edges
10. `BackupHistory()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `graphify` --references--> `backupFromFiles()`  [INFERRED]
  CLAUDE.md → src/lib/backups.ts
- `graphify` --references--> `runSync()`  [INFERRED]
  CLAUDE.md → src/lib/cloud.ts
- `Ludusavi Manifest` --references--> `MIT License (Ludusavi Manifest)`  [EXTRACTED]
  PRODUCT.md → public/ludusavi-manifest-license.txt
- `index.html App Shell` --implements--> `Brazilian Portuguese Interface Copy`  [INFERRED]
  index.html → PRODUCT.md
- `App()` --calls--> `setActiveAccount()`  [EXTRACTED]
  src/App.tsx → src/lib/db.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Save path catalog data sources** — product_save_path_catalog, src_data_builtin_catalog, src_data_gallery, src_data_windows_saves, product_pcgamingwiki, product_steamdb, product_ludusavi_manifest [EXTRACTED 1.00]
- **Cross-PC library continuity** — product_google_sign_in, product_supabase_cloud_sync, product_savesync_file_export, product_principle_same_library_everywhere [INFERRED 0.75]
- **Backup lifecycle (backup, retention, trash, restore)** — product_backup_zip_sha256, product_backup_limits, product_retention_limit, product_trash, product_manual_restore [INFERRED 0.85]

## Communities (24 total, 2 thin omitted)

### Community 0 - "Backups e Histórico"
Cohesion: 0.09
Nodes (46): BackupControls(), createBackup(), onFilesPicked(), BackupControlsProps, BackupHistory(), change(), download(), formatBytes() (+38 more)

### Community 1 - "GamePage.tsx"
Cohesion: 0.28
Nodes (9): lucide-react, react, CoverPickerProps, BUNDLED_COVERS, catalogCoverUrl(), GameArt(), GameArtProps, Tab (+1 more)

### Community 2 - "Nuvem Supabase"
Cohesion: 0.08
Nodes (50): graphify, @supabase/supabase-js, App(), AuthForm(), checkEmail(), checkNewPassword(), go(), run() (+42 more)

### Community 3 - "Shell do App"
Cohesion: 0.07
Nodes (41): APP_VERSION, dateTime, MainApp(), recordTransfer(), NAV_SECTIONS, Preferences, scanIn(), SECTION_DESCRIPTIONS (+33 more)

### Community 4 - "Produto e Página"
Cohesion: 0.08
Nodes (25): Dark Color Scheme (theme #09090a), index.html App Shell, Open Graph Metadata, #root Mount Point, savesync-icon.png Favicon, manifest.webmanifest (PWA), Backup Limits (512 files / 64 MB), Brazilian Portuguese Interface Copy (+17 more)

### Community 5 - "Transferência .savesync"
Cohesion: 0.14
Nodes (35): TransferPanel(), confirmImport(), runExport(), verify(), downloadBlob(), sha256(), checksumOf(), StoredBackup (+27 more)

### Community 6 - "Dependências npm"
Cohesion: 0.06
Nodes (38): dependencies, fflate@^0.8.2, lucide-react@^1.85.0, react@^19.0.0, react-dom@^19.0.0, @supabase/supabase-js@^2.120.0, devDependencies, @types/node@^22.20.7 (+30 more)

### Community 7 - "Fundo Animado"
Cohesion: 0.26
Nodes (16): AnimatedBackground(), resize(), update(), clamp01(), drawFrame(), fract(), glow(), green() (+8 more)

### Community 8 - "Config TypeScript"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+7 more)

### Community 9 - "Design System: SaveSync"
Cohesion: 0.06
Nodes (34): Backup barcode (signature), Barcode wordmark (sign-in), Buttons, Cards / Containers, Colors, Components, Design System: SaveSync, Do: (+26 more)

### Community 10 - "Deploy Vercel"
Cohesion: 0.33
Nodes (5): buildCommand, cleanUrls, headers, outputDirectory, trailingSlash

### Community 13 - "Library.tsx"
Cohesion: 0.16
Nodes (15): CatalogSearch(), COVERS, EmptyLibraryHero(), WALL, Library(), register(), submit(), LibraryState (+7 more)

### Community 14 - "CatalogSavePaths.tsx"
Cohesion: 0.30
Nodes (9): CatalogSavePaths(), DetectedFolder, SavePathList(), findSaveFolders(), GENERIC_FOLDERS, HintPattern, isMatchableHint(), normalizeSegment() (+1 more)

### Community 15 - "db.ts"
Cohesion: 0.26
Nodes (12): NoAccountLibraryNotice(), move(), Props, accountDbName(), countNoAccountGames(), DB_NAME, moveNoAccountLibraryTo(), openDb() (+4 more)

### Community 16 - "types.d.ts"
Cohesion: 0.22
Nodes (6): FileSystemDirectoryHandle, FileSystemHandle, FileSystemHandlePermissionDescriptor, react, InputHTMLAttributes, Window

### Community 17 - "BackupHistory.tsx"
Cohesion: 0.22
Nodes (7): BackupHistoryProps, dateTime, decimal, HistoryState, RestoreGuide(), CatalogDiscovery(), useCatalog()

### Community 18 - "catalog.ts"
Cohesion: 0.18
Nodes (17): BUILTIN_CATALOG, LocationBase, PlatformSaves, POPULAR_IDS, SAVE_OVERRIDES, SaveLocation, SEARCH_ALIASES, buildIndex() (+9 more)

### Community 19 - "BarcodeWordmark"
Cohesion: 0.43
Nodes (7): BarcodeWordmark(), layout(), paint(), run(), tick(), easeInOut(), seeded()

### Community 20 - "DataField"
Cohesion: 0.48
Nodes (6): DataField(), draw(), layout(), loop(), restart(), seeded()

### Community 21 - "CoverPicker"
Cohesion: 0.39
Nodes (7): CoverPicker(), apply(), onPicked(), COVER_SIZE_LIMIT, COVER_TYPES, coverErrorMessage(), prepareCover()

### Community 22 - "BackupMeta"
Cohesion: 0.47
Nodes (5): BackupBarcode(), placeBars(), Props, GamePageProps, BackupMeta

### Community 23 - "CatalogGame"
Cohesion: 0.33
Nodes (6): CatalogDiscoveryProps, CatalogSavePathsProps, CatalogSearchProps, LibraryProps, CatalogGame, CatalogIndex

## Knowledge Gaps
- **12 isolated node(s):** `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `SteamDB`, `#root Mount Point`, `manifest.webmanifest (PWA)` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 154 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `GamePage.tsx` to `Backups e Histórico`, `Nuvem Supabase`, `Shell do App`, `Transferência .savesync`, `Dependências npm`, `Fundo Animado`, `Library.tsx`, `CatalogSavePaths.tsx`, `db.ts`, `types.d.ts`, `BackupHistory.tsx`, `catalog.ts`, `BarcodeWordmark`, `DataField`, `BackupMeta`?**
  _High betweenness centrality (0.280) - this node is a cross-community bridge._
- **What connects `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `SteamDB` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backups e Histórico` be split into smaller, more focused modules?**
  _Cohesion score 0.09143686502177069 - nodes in this community are weakly interconnected._
- **Why does `src/data/windows-saves.json` connect `Produto e Página` to `Design System: SaveSync`, `catalog.ts`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Should `Nuvem Supabase` be split into smaller, more focused modules?**
  _Cohesion score 0.08215488215488216 - nodes in this community are weakly interconnected._
- **Why does `Ludusavi Manifest` connect `Design System: SaveSync` to `Produto e Página`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Should `Shell do App` be split into smaller, more focused modules?**
  _Cohesion score 0.07020408163265306 - nodes in this community are weakly interconnected._