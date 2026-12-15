// God of War (2005) native PC port: a static recompilation of God of War (PS2, USA SCUS-97399) into native C++, built
// from the player's own disc image. https://github.com/danielalves96/gow-pc-port (GPL-3.0, LICENSE). Catridge only
// downloads and runs its releases.
//
// Its releases are a launcher window with a setup wizard; Catridge runs the same build script and starts the game the
// way the launcher's own direct start does, without either window. Checked against release launcher-v0.4.0 on
// 2026-11-18 (not run: the user has no copy of this game):
// - releases: GitHub; the Windows file `God-Of-War-PC-Launcher_<version>_x64-portable.zip` (one top folder with
//   `God Of War - PC Launcher.exe`, `README.txt` and `kit/`: `install.cmd`, `install.ps1`, the prebuilt `bin/ps2_recomp.exe`
//   and `bin/ps2-tools.exe`, `.github/workflows/gow-launcher.yml` "Portable zip"); trust is GitHub's own SHA-256;
// - build: `kit/install.cmd` (`powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1 %*`) with the arguments the
//   wizard gives it (`gow-core/src/installer.rs` `install_arguments`): `-Iso <image> -Destination <folder> -NoPause
//   -Vu1MemoryLimitGB 4`, plus `-NoOptimize` (`install.ps1` `param`: no optimization run, the one stage that opens the
//   game by itself) and no `-InstallTools` (that one installs Visual Studio; the default clang compiler is downloaded
//   into the destination with a pinned SHA-256, nothing installed in Windows). Its steps print `==> <title>` (`Step`),
//   Ninja `[n/m]` while compiling, errors `[error] <text>` (`Fail`, exit 1); `-NoPause` never waits for a key. A
//   cancelled build resumes ("Finished steps are kept", docs/LAUNCHER.md). The destination must be ASCII only;
// - after it: `game/SCUS_973.99` and `build/ps2xRuntime/gow-2005.exe` in the destination (`installer.rs`
//   `installed_paths`, `game.rs` `EXECUTABLE_NAME`);
// - play: `"God Of War - PC Launcher.exe" --play` (docs/LAUNCHER.md "Starting the game without the launcher": the
//   settings become the game's environment, no window is created, the launcher ends when the game does; the window opens
//   only when the game can't start). `GOW_LAUNCHER_DATA_DIR` keeps its data folder (settings.json, logs) here instead of
//   %APPDATA% ("Where the launcher keeps things");
// - settings: `settings.json`, camelCase keys and defaults of `gow-core/src/settings.rs` `Settings` (SETTINGS_VERSION
//   14; `migrate` only fills what is missing from version 14 on); `executable`, `elf` and `iso` name the build and the
//   disc (`launch.rs` `validate`); `optimizationEnabled` off (no background rebuild), `autoUpdate` off;
// - saves: the memory card `game/Mcd001.ps2` and the game's own copies in `game/save-backups` (`saves.rs`).

catridge.recomp({
  id: "gow-2005",
  name: "God of War (2005) PC Port",
  game: "God of War",
  console: "ps2",
  summary: "God of War rebuilt as a native PC game from your own PS2 disc, with widescreen and higher resolutions.",
  homepage: "https://github.com/danielalves96/gow-pc-port",
  license: "GPL-3.0",
  install: "in-place",
  // README: about 20 GB free while installing (the extracted disc and the build).
  build_space_gb: 20,
  copy_hint: "Your God of War PS2 disc image, the USA release SCUS-97399 (.iso or .chd).",

  games: [
    {
      id: "SCUS-97399",
      title: "God of War",
      version: "USA disc",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/danielalves96/gow-pc-port/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    // Tags became `launcher-v<version>` (checked 2026-12-15: launcher-v0.1.0 to launcher-v0.4.0), so the version in the
    // file name is matched with `*` (each release has one portable zip); `{version}` gave `launcher-v0.4.0` before Catridge 1.0.13.
    windows_asset: "God-Of-War-PC-Launcher_*_x64-portable.zip",
    trust: "github-digest",
    max_bytes: 400000000,
  },

  launch_profile: {
    format: 1,
    name: "God of War (2005) PC Port",
    saves: ["{install}/gow/game/Mcd001.ps2", "{install}/gow/game/save-backups"],

    folders: {
      saves: [{ path: "{install}/gow/game" }],
      logs: [{ path: "{install}/launcher-data/logs" }],
    },

    inputs: [
      {
        id: "disc",
        label: "your God of War PS2 disc image (USA, SCUS-97399)",
        role: "game",
        formats: [{ type: "file", extensions: ["iso", "chd"] }],
      },
    ],

    start: {
      program: ["God Of War - PC Launcher.exe"],
      args: ["--play"],
      env: { GOW_LAUNCHER_DATA_DIR: "{install}/launcher-data" },
    },

    prepare: {
      program: ["kit/install.cmd"],
      args: [
        "-Iso",
        "{input:disc}",
        "-Destination",
        "{install}/gow",
        "-NoPause",
        "-NoOptimize",
        "-Vu1MemoryLimitGB",
        "4",
      ],
      label: "Building the game from your disc (10 to 20 minutes; the first time also downloads the build tools)",
      timeout: 14400,
      events: "lines",
      error_prefix: "[error] ",
      rebuild_on_update: true,
      // What the build leaves (`installer.rs` `installed_paths`): without them it hasn't built the game, whatever it exits
      // with, and Play would open the launcher's own window ("the window opens only when the game can't start").
      done: ["{install}/gow/build/ps2xRuntime/gow-2005.exe", "{install}/gow/game/SCUS_973.99"],

      steps: [
        {
          all: ["==> Checking tools"],
          label: "Checking the build tools",
          weight: 0.5,
        },
        {
          all: ["==> Downloading"],
          label: "Downloading the build tools (once)",
          weight: 2,
        },
        {
          all: ["==> Game data"],
          label: "Reading your disc",
          weight: 2,
        },
        {
          all: ["==> Configuring the build"],
          label: "Getting the build ready",
          weight: 1,
        },
        {
          all: ["==> Translating"],
          label: "Translating the game's code",
          weight: 2,
        },
        {
          all: ["==> Building the game"],
          label: "Compiling the game",
          weight: 10,
        },
      ],
    },

    config: [
      {
        id: "main",
        format: "json",
        file: [{ path: "{install}/launcher-data/settings.json" }],
        game_path: "iso",
        always: {
          executable: "\"{install}/gow/build/ps2xRuntime/gow-2005.exe\"",
          elf: "\"{install}/gow/game/SCUS_973.99\"",
          optimizationEnabled: "false",
          autoUpdate: "false",
        },
        new: { settingsVersion: "14", language: "\"en\"" },
      },
    ],

    settings: [
      // Settings from `settings.rs` `Settings` and docs/LAUNCHER.md "Graphics" (launcher-v0.4.0): displayMode fullscreen or
      // windowed (F11 in the game), internalResolution "0.25".."8" (2 recommended), aspectMode 4:3, 16:9, 16:10, 21:9, 32:9,
      // widescreen (Hor+ patch), filter fsr (bicubic + sharpening), bilinear or pixel, fxaa, fpsLimit 60 or 120
      // (`launch::fps_limit`), vsync, showFps, skipVideos, progressive480p.
      {
        id: "display",
        label: "Window",
        choices: [
          { label: "Full screen", set: { displayMode: "\"fullscreen\"" } },
          { label: "Windowed", set: { displayMode: "\"windowed\"" } },
        ],
        defaults: { displayMode: "\"fullscreen\"" },
      },
      {
        id: "scale",
        label: "Render resolution",
        help: "2x is recommended; from 3x up the game gets heavy.",
        choices: [
          { label: "1x (original)", set: { internalResolution: "\"1\"" } },
          { label: "2x", set: { internalResolution: "\"2\"" } },
          { label: "3x", set: { internalResolution: "\"3\"" } },
          { label: "4x", set: { internalResolution: "\"4\"" } },
          { label: "6x", set: { internalResolution: "\"6\"" } },
          { label: "8x", set: { internalResolution: "\"8\"" } },
        ],
        defaults: { internalResolution: "\"2\"" },
      },
      {
        id: "aspect",
        label: "Aspect ratio",
        help: "With widescreen on, the camera widens to the sides. 21:9 and 32:9 are experimental.",
        choices: [
          { label: "16:9", set: { aspectMode: "\"16:9\"" } },
          { label: "16:10", set: { aspectMode: "\"16:10\"" } },
          { label: "21:9", set: { aspectMode: "\"21:9\"" } },
          { label: "32:9", set: { aspectMode: "\"32:9\"" } },
          { label: "4:3", set: { aspectMode: "\"4:3\"" } },
        ],
        defaults: { aspectMode: "\"16:9\"" },
      },
      {
        id: "widescreen",
        label: "Widescreen",
        help: "Off keeps the game's original 4:3 picture.",
        choices: [{ label: "On", set: { widescreen: "true" } }, { label: "Off", set: { widescreen: "false" } }],
        defaults: { widescreen: "true" },
      },
      {
        id: "filter",
        label: "Upscaling",
        choices: [
          { label: "Bilinear (soft)", set: { filter: "\"bilinear\"" } },
          { label: "Bicubic (sharp)", set: { filter: "\"fsr\"" } },
          { label: "Pixel", set: { filter: "\"pixel\"" } },
        ],
        defaults: { filter: "\"bilinear\"" },
      },
      {
        id: "fxaa",
        label: "Anti-aliasing (FXAA)",
        choices: [{ label: "On", set: { fxaa: "true" } }, { label: "Off", set: { fxaa: "false" } }],
        defaults: { fxaa: "true" },
      },
      {
        id: "fps",
        label: "Frame rate",
        help: "The game was made for 60. 120 is experimental.",
        choices: [{ label: "60", set: { fpsLimit: "60" } }, { label: "120", set: { fpsLimit: "120" } }],
        defaults: { fpsLimit: "60" },
      },
      {
        id: "vsync",
        label: "V-Sync",
        choices: [{ label: "Off", set: { vsync: "false" } }, { label: "On", set: { vsync: "true" } }],
        defaults: { vsync: "false" },
      },
      {
        id: "show_fps",
        label: "Frame rate counter",
        choices: [{ label: "Off", set: { showFps: "false" } }, { label: "On", set: { showFps: "true" } }],
        defaults: { showFps: "false" },
      },
      {
        id: "videos",
        label: "Cutscene videos",
        choices: [{ label: "Play", set: { skipVideos: "false" } }, { label: "Skip", set: { skipVideos: "true" } }],
        defaults: { skipVideos: "false" },
      },
      {
        id: "progressive",
        label: "Progressive scan (480p)",
        help: "The game's sharp 480p mode. Off uses its softer interlaced mode.",
        choices: [
          { label: "On", set: { progressive480p: "true" } },
          { label: "Off", set: { progressive480p: "false" } },
        ],
        defaults: { progressive480p: "true" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start.
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { displayMode: "\"fullscreen\"" }, false: { displayMode: "\"windowed\"" } },
    },
  ],
});
