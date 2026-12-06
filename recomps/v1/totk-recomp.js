// TotK Recomp: a static recompilation of The Legend of Zelda: Tears of the Kingdom (Nintendo Switch) into a native
// PC program, built from the player's own copy, its update and their prod.keys.
// https://github.com/valentderah/totk-pc-recomp (MIT, LICENSE). Catridge only downloads and runs its releases.
//
// Its releases are a setup window (TotK-Setup.exe) over a Python builder; Catridge runs the builder itself, without
// the window, the way that window does. Checked against release v0.4.1 (tag commit f4e2d5e6, `VERSION`
// 0.4.1+6151ac4f) on 2026-11-18:
// - releases: GitHub; the Windows file `TotK-Setup-<version>-windows.zip` (one top folder), no recomplauncher.json,
//   so the profile is written here; trust is GitHub's own SHA-256 of the zip;
// - the builder: `python\python.exe -m installer` (`installer/__main__.py`; the embedded Python's `python314._pth`
//   lists `..`, the release folder). Its command line, `installer/cli.py` `main`: `--base FILE` (the base game, XCI or
//   NSP, or NSZ/XCZ), `--update FILE` (the 1.1.0, 1.2.1 or 1.4.3 update, NSP or NSZ), `--keys FILE` (prod.keys,
//   "read in place"), `--lang CODE` (a Switch language code, `installer/ini.py` `LANGUAGES`), `--dest DIR` (the
//   install folder; empty for a first install, `check.dest_not_empty`), `--firmware DIR` (only for the shared fonts
//   of Chinese and Korean text), `--dlss` (downloads nvngx_dlss.dll under NVIDIA's RTX SDK license). A folder that
//   already has `totk-install.json` resumes a cancelled build or updates with a newer release. Exit codes 0 done,
//   1 failed, 2 bad command line, 3 cancelled;
// - progress: JSON events on stdout, one a line (`installer/events.py`), worded from `installer/text/en.json`;
// - the game: `totk.exe` in the install folder (`events.py` `GAME_EXE`; README "Play totk.exe from the install
//   folder"); settings in `totk.ini` beside it, keys per section as `totk.ini.example` lists them (case-insensitive,
//   `[sections] only group lines`); mods in `mods` next to totk.exe (README, `[mods]`); saves and settings kept when a
//   newer setup runs on the same folder (README "To update").
// - the game's program id 0100F2C0115B6000 (its update 0100F2C0115B6800): Ryubing's title list,
//   `src/Ryujinx.Common/TitleIDs.cs` ("The Legend of Zelda: Tears of the Kingdom").

catridge.recomp({
  id: "totk-recomp",
  name: "TotK Recomp",
  game: "The Legend of Zelda: Tears of the Kingdom",
  console: "switch",
  summary: "Tears of the Kingdom rebuilt as a native PC game from your own copy, its update and your keys.",
  homepage: "https://github.com/valentderah/totk-pc-recomp",
  license: "MIT",
  install: "in-place",
  // The setup's first screen: about 36 GB free while it works (20 GB after).
  build_space_gb: 36,
  copy_hint: "Put your Tears of the Kingdom .nsp (or .xci) and its update .nsp (1.1.0, 1.2.1 or 1.4.3) in the same folder, and add your prod.keys on the BIOS & firmware page.",
  mods_dir: "game/mods",

  games: [
    {
      id: "0100F2C0115B6000",
      title: "The Legend of Zelda: Tears of the Kingdom",
      version: "the base game with its 1.1.0, 1.2.1 or 1.4.3 update beside it",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/valentderah/totk-pc-recomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "TotK-Setup-{version}-windows.zip",
    trust: "github-digest",
    // The Windows zip is about 160 MB.
    max_bytes: 800000000,
  },

  launch_profile: {
    format: 1,
    name: "TotK Recomp",

    // Saves: the runtime keeps the player's profile in `profile/` beside totk.exe (runtime/host.h: `<profile>/account.uid`,
    // which names the save data, and `<profile>/playtime.txt`), the saves in `profile/save/<account>` (seen after a real
    // start on 2026-11-18; `profile/save-backup` holds the runtime's own copies).
    saves: [
      "{install}/game/profile/save",
      "{install}/game/profile/account.uid",
      "{install}/game/profile/playtime.txt",
    ],

    folders: {
      saves: [{ path: "{install}/game/profile/save" }],
      logs: [{ path: "{install}/game" }],
    },

    inputs: [
      {
        id: "base",
        label: "your Tears of the Kingdom (.nsp, .xci, .nsz or .xcz)",
        role: "game",
        formats: [{ type: "file", extensions: ["nsp", "xci", "nsz", "xcz"] }],
      },
      {
        id: "update",
        label: "its update 1.1.0, 1.2.1 or 1.4.3 (the update's .nsp, in the same folder as the game)",
        role: "update",
      },
      {
        id: "keys",
        label: "your prod.keys (add them on the BIOS & firmware page)",
        role: "key",
        shared: "switch.prod-keys",
      },
    ],

    start: {
      program: ["game/totk.exe"],
    },

    prepare: {
      program: ["python/python.exe"],
      args: [
        "-m",
        "installer",
        "--base",
        "{input:base}",
        "--update",
        "{input:update}",
        "--keys",
        "{input:keys}",
        "--lang",
        "en-US",
        "--dest",
        "{install}/game",
      ],
      label: "Building the game from your copy (about 30 to 60 minutes)",
      timeout: 14400,
      events: "json",
      messages: "installer/text/en.json",

      options: [
        {
          id: "dlss",
          label: "NVIDIA DLSS",
          note: "Downloads NVIDIA's DLSS library for the game's DLAA and DLSS modes (RTX cards).",
          args: ["--dlss"],
          gpu: "nvidia",
          license: { name: "NVIDIA RTX SDK license", url: "https://github.com/NVIDIA/DLSS/blob/main/LICENSE.txt" },
        },
      ],
    },

    config: [
      {
        id: "main",
        format: "ini",
        file: [{ path: "{install}/game/totk.ini" }],
      },
    ],

    settings: [
      // Settings from totk.ini.example (v0.4.1): [display] fullscreen (0/1), vk_present (mailbox, the default when the driver
      // offers it; fifo; immediate), output_res (1280x720 to 7680x4320, default 1920x1080; the 21:9 sizes it lays the UI out
      // for), render_scale (game = 5/6, or 25 to 400 %), perf_overlay (off/fps/full); [frame rate] fps_limit (30, 40, 45, 60,
      // 90, 120, 144 or display; above 60 experimental); [language] lang (installer/ini.py LANGUAGES).
      {
        id: "fullscreen",
        label: "Window",
        help: "Borderless full screen, or a window. F11 switches in the game too.",
        choices: [
          { label: "Windowed", set: { "display/fullscreen": "0" } },
          { label: "Full screen", set: { "display/fullscreen": "1" } },
        ],
        defaults: { "display/fullscreen": "0" },
      },
      {
        id: "resolution",
        label: "Game resolution",
        help: "The size the game draws its picture and menus in. The 21:9 sizes fill an ultrawide screen without bars.",
        choices: [
          { label: "1080p", set: { "display/output_res": "1920x1080" } },
          { label: "1440p", set: { "display/output_res": "2560x1440" } },
          { label: "4K", set: { "display/output_res": "3840x2160" } },
          { label: "2560x1080 (21:9)", set: { "display/output_res": "2560x1080" } },
          { label: "3440x1440 (21:9)", set: { "display/output_res": "3440x1440" } },
        ],
        defaults: { "display/output_res": "1920x1080" },
      },
      {
        id: "render_scale",
        label: "3D render scale",
        help: "The scene's size against the game resolution. The game's own is 5/6; above 100 % sharpens edges and costs more.",
        choices: [
          { label: "Game's own", set: { "display/render_scale": "game" } },
          { label: "100 %", set: { "display/render_scale": "100" } },
          { label: "150 %", set: { "display/render_scale": "150" } },
          { label: "200 %", set: { "display/render_scale": "200" } },
        ],
        defaults: { "display/render_scale": "game" },
      },
      {
        id: "fps_limit",
        label: "Frame rate",
        help: "The game was made for 30. Above 60 is experimental.",
        choices: [
          { label: "30", set: { "frame rate/fps_limit": "30" } },
          { label: "60", set: { "frame rate/fps_limit": "60" } },
          { label: "90", set: { "frame rate/fps_limit": "90" } },
          { label: "120", set: { "frame rate/fps_limit": "120" } },
          { label: "144", set: { "frame rate/fps_limit": "144" } },
          { label: "Match display", set: { "frame rate/fps_limit": "display" } },
        ],
        defaults: { "frame rate/fps_limit": "60" },
      },
      {
        id: "vsync",
        label: "V-Sync",
        help: "Fast shows the newest frame at each refresh without tearing. On waits for the display. Off may tear.",
        choices: [
          { label: "Fast", set: { "display/vk_present": "mailbox" } },
          { label: "On", set: { "display/vk_present": "fifo" } },
          { label: "Off", set: { "display/vk_present": "immediate" } },
        ],
        defaults: { "display/vk_present": "mailbox" },
      },
      {
        id: "overlay",
        label: "Performance overlay",
        help: "Frame rate in the corner. F10 cycles it in the game.",
        choices: [
          { label: "Off", set: { "display/perf_overlay": "off" } },
          { label: "Frame rate", set: { "display/perf_overlay": "fps" } },
          { label: "Full", set: { "display/perf_overlay": "full" } },
        ],
        defaults: { "display/perf_overlay": "off" },
      },
      {
        id: "language",
        label: "Game language",
        help: "The language of the game's text and voices.",
        choices: [
          { label: "English (US)", set: { "language/lang": "en-US" } },
          { label: "English (UK)", set: { "language/lang": "en-GB" } },
          { label: "French", set: { "language/lang": "fr" } },
          { label: "German", set: { "language/lang": "de" } },
          { label: "Italian", set: { "language/lang": "it" } },
          { label: "Spanish", set: { "language/lang": "es" } },
          { label: "Spanish (Latin America)", set: { "language/lang": "es-419" } },
          { label: "Dutch", set: { "language/lang": "nl" } },
          { label: "Portuguese (Brazil)", set: { "language/lang": "pt-BR" } },
          { label: "Russian", set: { "language/lang": "ru" } },
          { label: "Japanese", set: { "language/lang": "ja" } },
        ],
        defaults: { "language/lang": "en-US" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start.
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { "display/fullscreen": "1" }, false: { "display/fullscreen": "0" } },
    },
  ],
});
