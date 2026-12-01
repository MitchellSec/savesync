# Graph Report - SaveSync  (2026-12-01)

## Corpus Check
- 53 files · ~41,238 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 2, .woff2 2, .example 1)

## Summary
- 484 nodes · 1096 edges · 21 communities (18 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.85)
- Token cost: 92,058 input · 0 output

## Graph Freshness
- Built from commit: `bfc9d8f4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backups e Histórico
- Library.tsx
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
- src-app-tsx.md
- Frontend Design
- db.ts
- types.d.ts
- GridBackground
- catalog.ts
- BarcodeWordmark
- DataField

## God Nodes (most connected - your core abstractions)
1. `withStore()` - 29 edges
2. `react` - 28 edges
3. `MainApp()` - 25 edges
4. `Library()` - 24 edges
5. `runSync()` - 20 edges
6. `AuthForm()` - 18 edges
7. `backupErrorMessage()` - 17 edges
8. `lucide-react` - 17 edges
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
- `App()` --calls--> `useCloudSession()`  [EXTRACTED]
  src/App.tsx → src/lib/cloud.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Save path catalog data sources** — product_save_path_catalog, src_data_builtin_catalog, src_data_gallery, src_data_windows_saves, product_pcgamingwiki, product_steamdb, product_ludusavi_manifest [EXTRACTED 1.00]
- **Cross-PC library continuity** — product_google_sign_in, product_supabase_cloud_sync, product_savesync_file_export, product_principle_same_library_everywhere [INFERRED 0.75]
- **Backup lifecycle (backup, retention, trash, restore)** — product_backup_zip_sha256, product_backup_limits, product_retention_limit, product_trash, product_manual_restore [INFERRED 0.85]

## Communities (21 total, 3 thin omitted)

### Community 0 - "Backups e Histórico"
Cohesion: 0.09
Nodes (44): BackupControls(), createBackup(), onFilesPicked(), BackupControlsProps, BackupHistory(), change(), download(), BackupHistoryProps (+36 more)

### Community 1 - "Library.tsx"
Cohesion: 0.07
Nodes (53): lucide-react, react, BackupBarcode(), placeBars(), Props, RestoreGuide(), CatalogDiscovery(), CatalogDiscoveryProps (+45 more)

### Community 2 - "Nuvem Supabase"
Cohesion: 0.08
Nodes (52): graphify, @supabase/supabase-js, AuthForm(), checkEmail(), checkNewPassword(), go(), run(), submit() (+44 more)

### Community 3 - "Shell do App"
Cohesion: 0.07
Nodes (40): react-dom, App(), APP_VERSION, dateTime, MainApp(), recordTransfer(), NAV_SECTIONS, Preferences (+32 more)

### Community 4 - "Produto e Página"
Cohesion: 0.10
Nodes (20): Dark Color Scheme (theme #09090a), index.html App Shell, Open Graph Metadata, #root Mount Point, savesync-icon.png Favicon, manifest.webmanifest (PWA), Backup Limits (512 files / 64 MB), Brazilian Portuguese Interface Copy (+12 more)

### Community 5 - "Transferência .savesync"
Cohesion: 0.13
Nodes (38): TransferPanel(), confirmImport(), runExport(), verify(), downloadBlob(), registerGameWithBackup(), sha256(), checksumOf() (+30 more)

### Community 6 - "Dependências npm"
Cohesion: 0.09
Nodes (27): dependencies, fflate@^0.8.2, lucide-react@^1.85.0, react@^19.0.0, react-dom@^19.0.0, @supabase/supabase-js@^2.120.0, devDependencies, @types/react@^19.0.0 (+19 more)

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

### Community 14 - "Frontend Design"
Cohesion: 0.29
Nodes (6): Design principles, Frontend Design, Ground your designs in the subject matter, More on writing in design, Process: plan, review against the brief, build, critique, Restraint and self-critique

### Community 15 - "db.ts"
Cohesion: 0.28
Nodes (11): NoAccountLibraryNotice(), move(), Props, accountDbName(), countNoAccountGames(), DB_NAME, moveNoAccountLibraryTo(), openDb() (+3 more)

### Community 16 - "types.d.ts"
Cohesion: 0.22
Nodes (6): FileSystemDirectoryHandle, FileSystemHandle, FileSystemHandlePermissionDescriptor, react, InputHTMLAttributes, Window

### Community 17 - "GridBackground"
Cohesion: 0.46
Nodes (7): ease(), GridBackground(), drawBase(), paint(), run(), stop(), tick()

### Community 18 - "catalog.ts"
Cohesion: 0.13
Nodes (22): PCGamingWiki, Save Path Catalog (~340 games), SteamDB, BUILTIN_CATALOG, LocationBase, PlatformSaves, POPULAR_IDS, SAVE_OVERRIDES (+14 more)

### Community 19 - "BarcodeWordmark"
Cohesion: 0.43
Nodes (7): BarcodeWordmark(), layout(), paint(), run(), tick(), easeInOut(), seeded()

### Community 20 - "DataField"
Cohesion: 0.48
Nodes (6): DataField(), draw(), layout(), loop(), restart(), seeded()

## Knowledge Gaps
- **12 isolated node(s):** `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point`, `manifest.webmanifest (PWA)`, `Dark Color Scheme (theme #09090a)` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 154 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Library.tsx` to `Backups e Histórico`, `Nuvem Supabase`, `Shell do App`, `Transferência .savesync`, `Dependências npm`, `Fundo Animado`, `db.ts`, `types.d.ts`, `GridBackground`, `catalog.ts`, `BarcodeWordmark`, `DataField`?**
  _High betweenness centrality (0.267) - this node is a cross-community bridge._
- **What connects `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backups e Histórico` be split into smaller, more focused modules?**
  _Cohesion score 0.09351432880844646 - nodes in this community are weakly interconnected._
- **Why does `src/data/windows-saves.json` connect `catalog.ts` to `Design System: SaveSync`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Should `Library.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06777493606138107 - nodes in this community are weakly interconnected._
- **Why does `Ludusavi Manifest` connect `Design System: SaveSync` to `catalog.ts`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **Should `Nuvem Supabase` be split into smaller, more focused modules?**
  _Cohesion score 0.07894736842105263 - nodes in this community are weakly interconnected._