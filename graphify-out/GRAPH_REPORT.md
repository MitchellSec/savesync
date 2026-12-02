# Graph Report - SaveSync  (2026-12-01)

## Corpus Check
- 55 files · ~43,386 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 2, .woff2 2, .example 1)

## Summary
- 489 nodes · 1116 edges · 17 communities (15 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.85)
- Token cost: 92,058 input · 0 output

## Graph Freshness
- Built from commit: `00ce06b3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backups e Histórico
- GridBackground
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
- types.d.ts
- react
- DataField
- CoverPicker

## God Nodes (most connected - your core abstractions)
1. `withStore()` - 29 edges
2. `react` - 29 edges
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
- `LibraryProps` --references--> `CatalogGame`  [EXTRACTED]
  src/components/Library.tsx → src/data/builtin-catalog.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Save path catalog data sources** — product_save_path_catalog, src_data_builtin_catalog, src_data_gallery, src_data_windows_saves, product_pcgamingwiki, product_steamdb, product_ludusavi_manifest [EXTRACTED 1.00]
- **Cross-PC library continuity** — product_google_sign_in, product_supabase_cloud_sync, product_savesync_file_export, product_principle_same_library_everywhere [INFERRED 0.75]
- **Backup lifecycle (backup, retention, trash, restore)** — product_backup_zip_sha256, product_backup_limits, product_retention_limit, product_trash, product_manual_restore [INFERRED 0.85]

## Communities (17 total, 2 thin omitted)

### Community 0 - "Backups e Histórico"
Cohesion: 0.06
Nodes (75): BackupBarcode(), placeBars(), Props, BackupControls(), createBackup(), onFilesPicked(), BackupControlsProps, BackupHistory() (+67 more)

### Community 1 - "GridBackground"
Cohesion: 0.46
Nodes (7): ease(), GridBackground(), drawBase(), paint(), run(), stop(), tick()

### Community 2 - "Nuvem Supabase"
Cohesion: 0.08
Nodes (54): graphify, @supabase/supabase-js, AuthForm(), checkEmail(), checkNewPassword(), go(), run(), submit() (+46 more)

### Community 3 - "Shell do App"
Cohesion: 0.07
Nodes (44): App(), APP_VERSION, dateTime, MainApp(), recordTransfer(), NAV_SECTIONS, Preferences, scanIn() (+36 more)

### Community 4 - "Produto e Página"
Cohesion: 0.07
Nodes (27): Dark Color Scheme (theme #09090a), index.html App Shell, Open Graph Metadata, #root Mount Point, savesync-icon.png Favicon, manifest.webmanifest (PWA), Backup Limits (512 files / 64 MB), Brazilian Portuguese Interface Copy (+19 more)

### Community 5 - "Transferência .savesync"
Cohesion: 0.14
Nodes (34): TransferPanel(), confirmImport(), runExport(), verify(), TransferPanelProps, downloadBlob(), sha256(), requestToPromise() (+26 more)

### Community 6 - "Dependências npm"
Cohesion: 0.06
Nodes (35): dependencies, fflate@^0.8.2, lucide-react@^1.85.0, react@^19.0.0, react-dom@^19.0.0, @supabase/supabase-js@^2.120.0, devDependencies, @types/node@^22.20.7 (+27 more)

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

### Community 16 - "types.d.ts"
Cohesion: 0.22
Nodes (6): FileSystemDirectoryHandle, FileSystemHandle, FileSystemHandlePermissionDescriptor, react, InputHTMLAttributes, Window

### Community 18 - "react"
Cohesion: 0.07
Nodes (46): PCGamingWiki, Save Path Catalog (~340 games), SteamDB, react, RestoreGuide(), CatalogDiscovery(), CatalogDiscoveryProps, CatalogSavePaths() (+38 more)

### Community 20 - "DataField"
Cohesion: 0.48
Nodes (6): DataField(), draw(), layout(), loop(), restart(), seeded()

### Community 21 - "CoverPicker"
Cohesion: 0.36
Nodes (8): CoverPicker(), apply(), onPicked(), CoverPickerProps, COVER_SIZE_LIMIT, COVER_TYPES, coverErrorMessage(), prepareCover()

## Knowledge Gaps
- **12 isolated node(s):** `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point`, `manifest.webmanifest (PWA)`, `Dark Color Scheme (theme #09090a)` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 154 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Backups e Histórico`, `GridBackground`, `Nuvem Supabase`, `Shell do App`, `Produto e Página`, `Transferência .savesync`, `Dependências npm`, `Fundo Animado`, `types.d.ts`, `DataField`, `CoverPicker`?**
  _High betweenness centrality (0.280) - this node is a cross-community bridge._
- **What connects `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backups e Histórico` be split into smaller, more focused modules?**
  _Cohesion score 0.06105006105006105 - nodes in this community are weakly interconnected._
- **Why does `src/data/windows-saves.json` connect `react` to `Design System: SaveSync`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Should `Nuvem Supabase` be split into smaller, more focused modules?**
  _Cohesion score 0.07656341320864991 - nodes in this community are weakly interconnected._
- **Why does `Ludusavi Manifest` connect `Design System: SaveSync` to `react`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Should `Shell do App` be split into smaller, more focused modules?**
  _Cohesion score 0.06848357791754019 - nodes in this community are weakly interconnected._