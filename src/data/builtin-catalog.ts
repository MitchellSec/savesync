// Hand-checked catalog entries, bundled with the app. The extended Steam catalog
// (gallery.json + windows-saves.json) is loaded lazily on top of these.

export type LocationBase = 'home' | 'documents' | 'data' | 'config' | 'installation';

export interface SaveLocation {
  base?: LocationBase;
  path?: string;
  hint: string;
}

export interface PlatformSaves {
  markers?: string[];
  locations: SaveLocation[];
}

export interface CatalogGame {
  id: string;
  name: string;
  source: string;
  windows?: PlatformSaves;
  linux?: PlatformSaves;
  saveNote?: string;
}

export const BUILTIN_CATALOG: CatalogGame[] = [
  {
    id: 'cyberpunk-2077',
    name: 'Cyberpunk 2077',
    source: 'https://support.cdprojektred.com/en/cyberpunk/pc/sp-technical/issue/1706/where-are-my-game-saves-located',
    windows: {
      markers: ['bin/x64/Cyberpunk2077.exe'],
      locations: [
        { base: 'home', path: 'Saved Games/CD Projekt Red/Cyberpunk 2077', hint: '%USERPROFILE%/Saved Games/CD Projekt Red/Cyberpunk 2077' },
      ],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'factorio',
    name: 'Factorio',
    source: 'https://wiki.factorio.com/Application_directory',
    windows: {
      markers: ['bin/x64/factorio.exe'],
      locations: [
        { base: 'installation', path: 'saves', hint: 'Pasta do jogo/saves (instalação portátil)' },
        { base: 'data', path: 'Factorio/saves', hint: '%APPDATA%/Factorio/saves' },
      ],
    },
    linux: {
      markers: ['bin/x64/factorio'],
      locations: [
        { base: 'installation', path: 'saves', hint: 'Pasta do jogo/saves (instalação portátil)' },
        { base: 'home', path: '.factorio/saves', hint: '~/.factorio/saves' },
      ],
    },
  },
  {
    id: 'hades',
    name: 'Hades',
    source: 'https://www.supergiantgames.com/faqs/hades/',
    windows: {
      markers: ['x64/Hades.exe', 'x64Vk/Hades.exe', 'Hades.exe'],
      locations: [{ base: 'documents', path: 'Saved Games/Hades', hint: 'Documentos/Saved Games/Hades' }],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'hades-ii',
    name: 'Hades II',
    source: 'https://www.supergiantgames.com/faqs/hades-ii/',
    windows: {
      markers: ['Ship/Hades2.exe', 'Hades2.exe'],
      locations: [{ base: 'home', path: 'Saved Games/Hades II', hint: '%USERPROFILE%/Saved Games/Hades II' }],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'kerbal-space-program',
    name: 'Kerbal Space Program',
    source: 'https://forum.kerbalspaceprogram.com/topic/83213-stock-support-bug-reporting-guide/',
    windows: {
      markers: ['KSP_x64.exe', 'KSP.exe'],
      locations: [{ base: 'installation', path: 'saves', hint: 'Pasta do jogo/saves' }],
    },
    linux: {
      markers: ['KSP.x86_64'],
      locations: [{ base: 'installation', path: 'saves', hint: 'Pasta do jogo/saves' }],
    },
  },
  {
    id: 'minecraft-java',
    name: 'Minecraft: Java Edition',
    source: 'https://help.minecraft.net/hc/en-us/articles/360053272471-Transfer-a-Minecraft-Java-Edition-World-to-a-New-Device-',
    windows: {
      markers: ['launcher_profiles.json', 'launcher_profiles_microsoft_store.json'],
      locations: [
        { base: 'installation', path: 'saves', hint: 'Pasta da instância/saves' },
        { base: 'data', path: '.minecraft/saves', hint: '%APPDATA%/.minecraft/saves' },
      ],
    },
    linux: {
      markers: ['launcher_profiles.json'],
      locations: [
        { base: 'installation', path: 'saves', hint: 'Pasta da instância/saves' },
        { base: 'home', path: '.minecraft/saves', hint: '~/.minecraft/saves' },
      ],
    },
  },
  {
    id: 'noita',
    name: 'Noita',
    source: 'https://noita.wiki.gg/wiki/Guide:Noita_folders',
    windows: {
      markers: ['noita.exe'],
      locations: [
        { base: 'home', path: 'AppData/LocalLow/Nolla_Games_Noita/save00', hint: '%USERPROFILE%/AppData/LocalLow/Nolla_Games_Noita/save00' },
      ],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'project-zomboid',
    name: 'Project Zomboid',
    source: 'https://theindiestone.com/forums/topic/47-tech-faq/',
    windows: {
      markers: ['ProjectZomboid64.exe', 'ProjectZomboid32.exe'],
      locations: [{ base: 'home', path: 'Zomboid/Saves', hint: '%USERPROFILE%/Zomboid/Saves' }],
    },
    linux: {
      markers: ['ProjectZomboid64', 'projectzomboid.sh'],
      locations: [{ base: 'home', path: 'Zomboid/Saves', hint: '~/Zomboid/Saves' }],
    },
  },
  {
    id: 'rimworld',
    name: 'RimWorld',
    source: 'https://rimworldwiki.com/wiki/Save_file',
    windows: {
      markers: ['RimWorldWin64.exe', 'RimWorldWin.exe'],
      locations: [
        {
          base: 'home',
          path: 'AppData/LocalLow/Ludeon Studios/RimWorld by Ludeon Studios/Saves',
          hint: '%USERPROFILE%/AppData/LocalLow/Ludeon Studios/RimWorld by Ludeon Studios/Saves',
        },
      ],
    },
    linux: {
      markers: ['RimWorldLinux'],
      locations: [
        {
          base: 'config',
          path: 'unity3d/Ludeon Studios/RimWorld by Ludeon Studios/Saves',
          hint: '~/.config/unity3d/Ludeon Studios/RimWorld by Ludeon Studios/Saves',
        },
      ],
    },
  },
  {
    id: 'stardew-valley',
    name: 'Stardew Valley',
    source: 'https://stardewvalleywiki.com/Saves',
    windows: {
      markers: ['Stardew Valley.exe', 'StardewValley.exe'],
      locations: [{ base: 'data', path: 'StardewValley/Saves', hint: '%APPDATA%/StardewValley/Saves' }],
    },
    linux: {
      markers: ['StardewValley', 'StardewValley-original'],
      locations: [{ base: 'config', path: 'StardewValley/Saves', hint: '~/.config/StardewValley/Saves' }],
    },
  },
  {
    id: 'terraria',
    name: 'Terraria',
    source: 'https://terraria.wiki.gg/wiki/Guide:Setting_up_a_Terraria_server',
    windows: {
      markers: ['Terraria.exe'],
      locations: [{ base: 'documents', path: 'My Games/Terraria', hint: 'Documentos/My Games/Terraria (Players e Worlds)' }],
    },
    linux: {
      markers: ['Terraria', 'Terraria.bin.x86_64'],
      locations: [{ base: 'data', path: 'Terraria', hint: '~/.local/share/Terraria (Players e Worlds)' }],
    },
  },
  {
    id: 'the-sims-4',
    name: 'The Sims 4',
    source: 'https://help.ea.com/en/articles/the-sims/the-sims-4/how-to-restore-a-previous-saved-game/',
    windows: {
      markers: ['Game/Bin/TS4_x64.exe', 'Game/Bin/TS4_DX9_x64.exe'],
      locations: [
        { base: 'documents', path: 'Electronic Arts/The Sims 4/saves', hint: 'Documentos/Electronic Arts/The Sims 4/saves' },
      ],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'the-witcher-3',
    name: 'The Witcher 3: Wild Hunt',
    source: 'https://support.cdprojektred.com/en/witcher-3/pc/sp-technical/issue/2599/how-do-i-perform-a-clean-install-of-the-game-1',
    windows: {
      markers: ['bin/x64/witcher3.exe', 'bin/x64_dx12/witcher3.exe'],
      locations: [{ base: 'documents', path: 'The Witcher 3/gamesaves', hint: 'Documentos/The Witcher 3/gamesaves' }],
    },
    linux: { markers: [], locations: [] },
  },
  {
    id: 'valheim',
    name: 'Valheim',
    source: 'https://www.valheimgame.com/support/a-guide-to-dedicated-servers/',
    windows: {
      markers: ['valheim.exe'],
      locations: [
        { base: 'home', path: 'AppData/LocalLow/IronGate/Valheim', hint: '%USERPROFILE%/AppData/LocalLow/IronGate/Valheim' },
      ],
    },
    linux: {
      markers: ['valheim.x86_64'],
      locations: [{ base: 'config', path: 'unity3d/IronGate/Valheim', hint: '~/.config/unity3d/IronGate/Valheim' }],
    },
  },
];

/** Extra search terms (abbreviations, alternate spellings) per catalog id. */
export const SEARCH_ALIASES: Record<string, string> = {
  'steam-1174180': 'RDR2 Red Dead 2',
  'steam-3240220': 'GTA V GTA 5 Enhanced',
  'steam-271590': 'GTA V GTA 5 Legacy',
  'steam-1086940': 'BG3 Baldurs Gate 3',
  'steam-1245620': 'Eldenring',
  'steam-2050650': 'RE4 Resident Evil 4 Remake',
  'steam-367520': 'HK Hollowknight',
  'the-witcher-3': 'Witcher 3 Wild Hunt',
  'the-sims-4': 'TS4 Sims 4',
  'minecraft-java': 'Minecraft Java',
};

/** Official save locations that override the generic Steam data. */
export const SAVE_OVERRIDES: Record<string, { source: string; hint: string }> = {
  'steam-1174180': {
    source: 'https://support.rockstargames.com/articles/7tvyey2iiQKY7Nkkw16lBn/how-to-perform-clean-install-of-red-dead-redemption-2-on-pc',
    hint: 'Documentos/Rockstar Games/Red Dead Redemption 2',
  },
  'steam-2651280': {
    source: 'https://support.nixxes.com/hc/en-us/articles/49284485981331-I-am-stuck-or-can-t-progress-the-game',
    hint: "Documentos/Marvel's Spider-Man 2",
  },
  'steam-1817070': {
    source: 'https://support.nixxes.com/hc/en-us/articles/48438595745043-I-am-stuck-or-can-t-progress-the-game',
    hint: "Documentos/Marvel's Spider-Man Remastered",
  },
  'steam-1086940': {
    source: 'https://larian.com/support/faqs/retrieving-requested-files_81',
    hint: "%LOCALAPPDATA%/Larian Studios/Baldur's Gate 3/PlayerProfiles/Public/Savegames/Story",
  },
  'steam-1716740': {
    source: 'https://help.bethesda.net/app/answers/detail/a_id/62109/',
    hint: 'Documentos/My Games/Starfield',
  },
};

/** Covers shown when the registration search is empty. */
export const POPULAR_IDS = [
  'steam-1174180',
  'minecraft-java',
  'cyberpunk-2077',
  'the-sims-4',
  'steam-1245620',
  'stardew-valley',
  'steam-1903340',
  'steam-2651280',
];
