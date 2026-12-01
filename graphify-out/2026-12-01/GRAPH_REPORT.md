# Graph Report - SaveSync  (2026-12-01)

## Corpus Check
- 56 files · ~44,171 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .woff2 2, .example 1)

## Summary
- 452 nodes · 1031 edges · 17 communities (14 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.85)
- Token cost: 92,058 input · 0 output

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

## God Nodes (most connected - your core abstractions)
1. `withStore()` - 29 edges
2. `react` - 25 edges
3. `Library()` - 24 edges
4. `MainApp()` - 21 edges
5. `runSync()` - 20 edges
6. `AuthForm()` - 18 edges
7. `backupErrorMessage()` - 17 edges
8. `lucide-react` - 16 edges
9. `BackupHistory()` - 15 edges
10. `GamePage()` - 14 edges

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

## Communities (17 total, 3 thin omitted)

### Community 0 - "Backups e Histórico"
Cohesion: 0.08
Nodes (59): BackupBarcode(), placeBars(), Props, BackupControls(), createBackup(), onFilesPicked(), BackupControlsProps, BackupHistory() (+51 more)

### Community 1 - "Library.tsx"
Cohesion: 0.06
Nodes (55): lucide-react, react, RestoreGuide(), CatalogDiscovery(), CatalogDiscoveryProps, CatalogSavePaths(), CatalogSavePathsProps, DetectedFolder (+47 more)

### Community 2 - "Nuvem Supabase"
Cohesion: 0.08
Nodes (53): graphify, @supabase/supabase-js@^2.120.0, @supabase/supabase-js, AuthForm(), checkEmail(), checkNewPassword(), go(), run() (+45 more)

### Community 3 - "Shell do App"
Cohesion: 0.07
Nodes (40): App(), APP_VERSION, dateTime, MainApp(), recordTransfer(), Preferences, scanIn(), SECTION_DESCRIPTIONS (+32 more)

### Community 4 - "Produto e Página"
Cohesion: 0.07
Nodes (28): Dark Color Scheme (theme #09090a), index.html App Shell, Open Graph Metadata, #root Mount Point, savesync-icon.png Favicon, manifest.webmanifest (PWA), Backup Limits (512 files / 64 MB), Brazilian Portuguese Interface Copy (+20 more)

### Community 5 - "Transferência .savesync"
Cohesion: 0.13
Nodes (37): TransferPanel(), confirmImport(), runExport(), verify(), TransferPanelProps, downloadBlob(), sha256(), checksumOf() (+29 more)

### Community 6 - "Dependências npm"
Cohesion: 0.09
Nodes (27): dependencies, fflate@^0.8.2, lucide-react@^1.85.0, react@^19.0.0, react-dom@^19.0.0, devDependencies, @types/react@^19.0.0, @types/react-dom@^19.0.0 (+19 more)

### Community 7 - "Fundo Animado"
Cohesion: 0.26
Nodes (16): AnimatedBackground(), resize(), update(), clamp01(), drawFrame(), fract(), glow(), green() (+8 more)

### Community 8 - "Config TypeScript"
Cohesion: 0.12
Nodes (15): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+7 more)

### Community 9 - "Design System: SaveSync"
Cohesion: 0.08
Nodes (24): Backup barcode (signature), Buttons, Cards / Containers, Colors, Components, Data field (sign-in), Design System: SaveSync, Do: (+16 more)

### Community 10 - "Deploy Vercel"
Cohesion: 0.33
Nodes (5): buildCommand, cleanUrls, headers, outputDirectory, trailingSlash

### Community 14 - "Frontend Design"
Cohesion: 0.29
Nodes (6): Design principles, Frontend Design, Ground your designs in the subject matter, More on writing in design, Process: plan, review against the brief, build, critique, Restraint and self-critique

### Community 15 - "db.ts"
Cohesion: 0.26
Nodes (12): NoAccountLibraryNotice(), move(), Props, accountDbName(), countNoAccountGames(), DB_NAME, moveNoAccountLibraryTo(), openDb() (+4 more)

### Community 16 - "types.d.ts"
Cohesion: 0.22
Nodes (6): FileSystemDirectoryHandle, FileSystemHandle, FileSystemHandlePermissionDescriptor, react, InputHTMLAttributes, Window

## Knowledge Gaps
- **12 isolated node(s):** `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point`, `manifest.webmanifest (PWA)`, `Dark Color Scheme (theme #09090a)` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 146 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Library.tsx` to `Backups e Histórico`, `Nuvem Supabase`, `Shell do App`, `Transferência .savesync`, `Dependências npm`, `Fundo Animado`, `db.ts`, `types.d.ts`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **What connects `Accent Color Theme Picker`, `Neon Green #A6FF00 Brand Color`, `#root Mount Point` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backups e Histórico` be split into smaller, more focused modules?**
  _Cohesion score 0.07502131287297528 - nodes in this community are weakly interconnected._
- **Why does `index.html App Shell` connect `Produto e Página` to `Shell do App`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Library.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06376811594202898 - nodes in this community are weakly interconnected._
- **Should `Nuvem Supabase` be split into smaller, more focused modules?**
  _Cohesion score 0.07743496672716274 - nodes in this community are weakly interconnected._
- **Should `Shell do App` be split into smaller, more focused modules?**
  _Cohesion score 0.07474600870827286 - nodes in this community are weakly interconnected._