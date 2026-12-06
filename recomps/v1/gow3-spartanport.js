// SpartanPort: an unofficial PC port of God of War III Remastered (PS4) that runs the game's own code natively, from
// the player's own PS4 dump. https://github.com/FelipePrado0/SpartanPort (GPL-2.0, LICENSE). Catridge only downloads
// and runs its releases. (The PS3 release of God of War III has no PC port yet; this one takes the PS4 Remastered dump.)
//
// Its releases open a launcher window; Catridge uses the launcher's own windowless routes instead. Checked against
// release windows-v3.2.1 (`launcher-rust/`) on 2026-11-18 (not run: the user has no copy of this game):
// - releases: GitHub; the Windows file `spartanport-windows.zip` with `SpartanPort.exe` (RecompLauncher's listing,
//   README "Open SpartanPort.exe"); trust is GitHub's own SHA-256;
// - setup: `SpartanPort.exe --prepare --game <folder>` (`src/startup.rs` routes, `src/runner/mod.rs` `prepare`:
//   "RecompLauncher's setup step: the image preparation and the content profile of that folder ... no probe, no window
//   and no game", printing `progress <0 to 1> <text>` lines, exit 0 or 1 with the reason). The folder is the dump with
//   `eboot.bin`, `sce_module` and `sce_sys` (CUSA01623 or CUSA01715, version 01.00 or 01.02, README);
// - play: `SpartanPort.exe --play` (`src/main.rs` `Route::Play`, `runner::play`): the game with the saved settings and no
//   launcher window when `game_dir` holds a usable dump (else the window opens); it ends with the game;
// - files beside the exe on Windows (`src/core/paths.rs`: the data folder is the port folder): `settings.json`, the
//   launcher's settings (`src/core/catalog.rs` `SETTINGS`, app rows: `game_dir`, `discord_rpc` on by default,
//   `check_updates` off), and `spartanport.ini`, the game's (flat `key=value` lines, `src/core/ini.rs`; ini rows:
//   `display_mode` windowed/borderless/fullscreen, `render_resolution` (`options.rs` `RESOLUTIONS`), `vsync` and
//   `show_fps` 0/1, `fps_limit` (`FPS_LIMITS`, 0 unlimited), `anisotropy` (`ANISOTROPY`), `anti_aliasing` off/fxaa/smaa,
//   `upscaler` (`UPSCALERS`));
// - saves: `user/savedata/1/<game id>/` beside the exe (README "Where the files are").

catridge.recomp({
  id: "gow3-spartanport",
  name: "SpartanPort (God of War III)",
  game: "God of War III Remastered",
  console: "ps4",
  summary: "God of War III Remastered as a native PC game from your own PS4 dump.",
  homepage: "https://github.com/FelipePrado0/SpartanPort",
  license: "GPL-2.0",
  install: "in-place",
  build_space_gb: 10,
  copy_hint: "Your own PS4 dump of God of War III Remastered (CUSA01623 or CUSA01715, version 01.00 or 01.02): the folder with eboot.bin.",

  games: [
    {
      id: "CUSA-01623",
      title: "God of War III Remastered",
      version: "US, 01.00 or 01.02",
    },
    {
      id: "CUSA01623",
      title: "God of War III Remastered",
      version: "US, 01.00 or 01.02",
    },
    {
      id: "CUSA-01715",
      title: "God of War III Remastered",
      version: "Europe, 01.00 or 01.02",
    },
    {
      id: "CUSA01715",
      title: "God of War III Remastered",
      version: "Europe, 01.00 or 01.02",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/FelipePrado0/SpartanPort/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "spartanport-windows.zip",
    trust: "github-digest",
    max_bytes: 1000000000,
  },

  launch_profile: {
    format: 1,
    name: "SpartanPort (God of War III)",
    saves: ["{install}/user/savedata"],

    folders: {
      saves: [{ path: "{install}/user/savedata" }],
      logs: [{ path: "{install}/user" }],
    },

    inputs: [
      {
        id: "game",
        label: "your God of War III Remastered PS4 dump (the folder with eboot.bin)",
        role: "game",
        formats: [{ type: "folder" }],
      },
    ],

    start: {
      program: ["SpartanPort.exe"],
      args: ["--play"],
    },

    prepare: {
      program: ["SpartanPort.exe"],
      args: ["--prepare", "--game", "{input:game}"],
      label: "Preparing the game from your dump",
      timeout: 7200,
    },

    config: [
      // The game's settings (main, so Catridge's own full-screen setting reaches `display_mode`).
      {
        id: "main",
        format: "ini",
        file: [{ path: "{install}/spartanport.ini" }],
      },
      // The launcher's: where the dump is (set before each start), no update check, and its own Discord status off from the
      // start (Catridge shows the game on Discord).
      {
        id: "launcher",
        format: "json",
        file: [{ path: "{install}/settings.json" }],
        game_path: "game_dir",
        always: { check_updates: "false" },
        new: { discord_rpc: "false" },
      },
    ],

    settings: [
      {
        id: "display",
        label: "Window",
        choices: [
          { label: "Full screen", set: { display_mode: "fullscreen" } },
          { label: "Borderless", set: { display_mode: "borderless" } },
          { label: "Windowed", set: { display_mode: "windowed" } },
        ],
        defaults: { display_mode: "windowed" },
      },
      {
        id: "resolution",
        label: "Resolution",
        help: "What the game draws at.",
        choices: [
          { label: "1080p (original)", set: { render_resolution: "native" } },
          { label: "720p", set: { render_resolution: "720p" } },
          { label: "900p", set: { render_resolution: "900p" } },
          { label: "1440p", set: { render_resolution: "1440p" } },
          { label: "1800p", set: { render_resolution: "1800p" } },
          { label: "4K", set: { render_resolution: "4K" } },
          { label: "2560x1080 (21:9)", set: { render_resolution: "2560x1080" } },
          { label: "3440x1440 (21:9)", set: { render_resolution: "3440x1440" } },
        ],
        defaults: { render_resolution: "native" },
      },
      {
        id: "fps",
        label: "Frame rate cap",
        choices: [
          { label: "Unlimited", set: { fps_limit: "0" } },
          { label: "30", set: { fps_limit: "30" } },
          { label: "60", set: { fps_limit: "60" } },
          { label: "120", set: { fps_limit: "120" } },
          { label: "144", set: { fps_limit: "144" } },
          { label: "240", set: { fps_limit: "240" } },
        ],
        defaults: { fps_limit: "0" },
      },
      {
        id: "vsync",
        label: "V-Sync",
        choices: [{ label: "On", set: { vsync: "1" } }, { label: "Off", set: { vsync: "0" } }],
        defaults: { vsync: "1" },
      },
      {
        id: "aa",
        label: "Anti-aliasing",
        choices: [
          { label: "Off", set: { anti_aliasing: "off" } },
          { label: "FXAA", set: { anti_aliasing: "fxaa" } },
          { label: "SMAA", set: { anti_aliasing: "smaa" } },
        ],
        defaults: { anti_aliasing: "off" },
      },
      {
        id: "upscaler",
        label: "Upscaler",
        choices: [
          { label: "Off", set: { upscaler: "off" } },
          { label: "FSR 3.1", set: { upscaler: "fsr3" } },
          { label: "TAA", set: { upscaler: "taa" } },
        ],
        defaults: { upscaler: "off" },
      },
      {
        id: "aniso",
        label: "Texture filtering",
        help: "Keeps textures sharp at an angle.",
        choices: [
          { label: "Game's own", set: { anisotropy: "0" } },
          { label: "4x", set: { anisotropy: "4" } },
          { label: "8x", set: { anisotropy: "8" } },
          { label: "16x", set: { anisotropy: "16" } },
        ],
        defaults: { anisotropy: "0" },
      },
      {
        id: "show_fps",
        label: "Frame rate counter",
        choices: [{ label: "On", set: { show_fps: "1" } }, { label: "Off", set: { show_fps: "0" } }],
        defaults: { show_fps: "1" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start.
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { display_mode: "fullscreen" }, false: { display_mode: "windowed" } },
    },
  ],
});
