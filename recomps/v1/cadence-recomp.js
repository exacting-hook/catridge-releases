// Cadence of Hyrule Recomp: a static recompilation of Cadence of Hyrule – Crypt of the NecroDancer Featuring The Legend
// of Zelda (Nintendo Switch) into a native PC program, built from the player's own copy, its 1.5.0 update and their
// prod.keys. https://github.com/SilvioDiaz/cadence-pc-recomp (MIT, LICENSE). Catridge only downloads and runs its releases.
//
// A fork of TotK Recomp (README: "the lifter, the runtime, the installer and almost everything else come from there"), so
// Catridge runs its builder as it does TotK Recomp's (`totk-recomp.toml`), without the setup window. Checked against release
// v0.1.3 (`VERSION` 0.1.3+e035988) on 2026-11-19 (not run: the user has no copy of this game):
// - releases: GitHub; the Windows file `Cadence-Setup-<version>-windows-x64.zip` (one top folder `Cadence-Setup` with
//   `python/python.exe`, `installer/`, `bin/`, `llvm/`), trust is GitHub's own SHA-256;
// - the builder: `python\python.exe -m installer` (`installer/cli.py` `main`): `--base` (the base game 1.0.0, NSP, XCI, NSZ
//   or XCZ), `--update` (the 1.5.0 update), `--keys` (prod.keys), `--lang`, `--dest` (the install folder); DLC is found in
//   the base game's folder and its subfolders when no `--dlc` is given; JSON events on stdout worded from
//   `installer/text/en.json`; a folder with its install record resumes; exit codes 0 done, 1 failed, 2 bad command line,
//   3 cancelled;
// - the game: `cadence.exe` in the install folder, settings in `cadence.ini` beside it (`tools/game_profile.py`
//   `cadence`: `file` = "cadence"), saves in `profile/save` (the release's own `recomplauncher.json`);
// - the game's ids: base 01000B900D8B0000, update 01000B900D8B0800 (`tools/game_profile.py`).

catridge.recomp({
  id: "cadence-recomp",
  name: "Cadence of Hyrule Recomp",
  game: "Cadence of Hyrule",
  console: "switch",
  summary: "Cadence of Hyrule rebuilt as a native PC game from your own copy, its 1.5.0 update and your keys.",
  homepage: "https://github.com/SilvioDiaz/cadence-pc-recomp",
  license: "MIT",
  install: "in-place",
  // README "Requirements": about 12 GB free during setup.
  build_space_gb: 12,
  copy_hint: "Put your Cadence of Hyrule .nsp (or .xci) and its 1.5.0 update .nsp in the same folder (DLC too, if you have it), and add your prod.keys on the BIOS & firmware page.",

  games: [
    {
      id: "01000B900D8B0000",
      title: "Cadence of Hyrule",
      version: "the base game 1.0.0 with its 1.5.0 update beside it",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/SilvioDiaz/cadence-pc-recomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "Cadence-Setup-{version}-windows-x64.zip",
    trust: "github-digest",
    // The Windows zip is about 510 MB unpacked, 180 MB zipped.
    max_bytes: 1000000000,
  },

  launch_profile: {
    format: 1,
    name: "Cadence of Hyrule Recomp",
    saves: ["{install}/game/profile/save"],

    folders: {
      saves: [{ path: "{install}/game/profile" }],
      logs: [{ path: "{install}/game/logs" }],
    },

    inputs: [
      {
        id: "base",
        label: "your Cadence of Hyrule (.nsp, .xci, .nsz or .xcz)",
        role: "game",
        formats: [{ type: "file", extensions: ["nsp", "xci", "nsz", "xcz"] }],
      },
      {
        id: "update",
        label: "its 1.5.0 update (the update's .nsp, in the same folder as the game)",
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
      program: ["game/cadence.exe"],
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
      label: "Building the game from your copy (a few minutes)",
      timeout: 7200,
      events: "json",
      messages: "installer/text/en.json",
    },

    config: [
      {
        id: "main",
        format: "ini",
        file: [{ path: "{install}/game/cadence.ini" }],
      },
    ],

    settings: [
      // Settings as the release's own `recomplauncher.json` names them (v0.1.3); the runtime reads `cadence.ini`'s keys whatever
      // section they are in (TotK Recomp's `[sections] only group lines`, `totk.ini.example`).
      {
        id: "window",
        label: "Window",
        help: "Full screen fills your screen; windowed uses the window size.",
        choices: [{ label: "Windowed", set: { fullscreen: "0" } }, { label: "Full screen", set: { fullscreen: "1" } }],
        defaults: { fullscreen: "0" },
      },
      {
        id: "window_size",
        label: "Window size",
        help: "The size of the game's window when it isn't full screen.",
        choices: [
          { label: "1280 x 720", set: { window_size: "1280x720" } },
          { label: "1600 x 900", set: { window_size: "1600x900" } },
          { label: "1920 x 1080", set: { window_size: "1920x1080" } },
          { label: "2560 x 1440", set: { window_size: "2560x1440" } },
          { label: "3840 x 2160", set: { window_size: "3840x2160" } },
        ],
        defaults: { window_size: "1920x1080" },
      },
      {
        id: "present",
        label: "Frame pacing",
        help: "Low latency shows the newest frame without tearing. V-Sync waits for the screen. Immediate never waits and can tear.",
        choices: [
          { label: "Low latency", set: { vk_present: "mailbox" } },
          { label: "V-Sync", set: { vk_present: "fifo" } },
          { label: "Immediate", set: { vk_present: "immediate" } },
        ],
        defaults: { vk_present: "mailbox" },
      },
      {
        id: "upscaling",
        label: "Upscaling",
        help: "How the game's picture is fitted to your screen. FSR is sharper; Bilinear is softer.",
        choices: [{ label: "FSR", set: { upscaler: "fsr" } }, { label: "Bilinear", set: { upscaler: "bilinear" } }],
        defaults: { upscaler: "fsr" },
      },
      {
        id: "aspect",
        label: "Picture shape",
        help: "Fit keeps the game's 16:9 picture with bars on other screens. Stretch fills the screen.",
        choices: [{ label: "Fit", set: { aspect: "fit" } }, { label: "Stretch", set: { aspect: "stretch" } }],
        defaults: { aspect: "fit" },
      },
      {
        id: "filtering",
        label: "Texture filtering",
        help: "Keeps textures sharp at shallow angles.",
        choices: [
          { label: "Game's own", set: { aniso: "game" } },
          { label: "4x", set: { aniso: "4" } },
          { label: "8x", set: { aniso: "8" } },
          { label: "16x", set: { aniso: "16" } },
        ],
        defaults: { aniso: "game" },
      },
      {
        id: "buttons",
        label: "Button layout",
        help: "Which button is the Switch's A. Nintendo goes by position, Xbox by the letter. Automatic follows the controller.",
        choices: [
          { label: "Automatic", set: { pad_layout: "auto" } },
          { label: "Nintendo", set: { pad_layout: "nintendo" } },
          { label: "Xbox", set: { pad_layout: "xbox" } },
        ],
        defaults: { pad_layout: "auto" },
      },
      {
        id: "overlay",
        label: "Performance overlay",
        help: "Frame rate in a corner. F10 switches it in the game.",
        choices: [
          { label: "Off", set: { perf_overlay: "off" } },
          { label: "Frame rate", set: { perf_overlay: "fps" } },
          { label: "Full", set: { perf_overlay: "full" } },
        ],
        defaults: { perf_overlay: "off" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start.
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { fullscreen: "1" }, false: { fullscreen: "0" } },
    },
  ],
});
