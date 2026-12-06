// God of War PSP, Ghost of Sparta: the same release as `gow-coo.toml` (read that file's notes: everything there holds
// here with `gos` for `coo`), for God of War: Ghost of Sparta, in its own folder.
// https://github.com/DrummingBird1/gow-psp-recomp (GPL-3.0, LICENSE). Catridge only downloads and runs its releases.
// Checked against v1.6.0 `tools/launcher.pyw` on 2026-11-18: `GAMES["gos"]` (id UCUS98737, saves in `build/ms0_gos`),
// `REGIONAL` (UCES01401 Europe, UCES01473 Europe v1.01; "not tested on these discs by us"), the build folder
// `build/mingw_gos_full`.

catridge.recomp({
  id: "gow-gos",
  name: "God of War PSP: Ghost of Sparta",
  game: "God of War: Ghost of Sparta",
  console: "psp",
  summary: "Ghost of Sparta rebuilt as a native PC game from your own disc, with 4K, MSAA, HDR and high frame rates.",
  homepage: "https://github.com/DrummingBird1/gow-psp-recomp",
  license: "GPL-3.0",
  install: "in-place",
  // The build folders and the portable build tools (about 550 MB unpacked), with room to spare.
  build_space_gb: 3,
  copy_hint: "Your US or European disc image of God of War: Ghost of Sparta (.iso or .chd).",

  games: [
    {
      id: "UCUS-98737",
      title: "God of War: Ghost of Sparta",
      version: "US disc",
    },
    {
      id: "UCES-01401",
      title: "God of War: Ghost of Sparta",
      version: "European disc (not tested by the project yet)",
    },
    {
      id: "UCES-01473",
      title: "God of War: Ghost of Sparta",
      version: "European disc v1.01 (not tested by the project yet)",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/DrummingBird1/gow-psp-recomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "GoW_PSP_Launcher-v{version}.zip",
    trust: "github-digest",
    max_bytes: 300000000,
  },

  launch_profile: {
    format: 1,
    name: "God of War PSP: Ghost of Sparta",
    saves: ["{install}/GoW_PSP_data/build/ms0_gos/PSP/SAVEDATA"],

    folders: {
      saves: [{ path: "{install}/GoW_PSP_data/build/ms0_gos/PSP/SAVEDATA" }],
      logs: [{ path: "{install}/GoW_PSP_data/build" }],
    },

    inputs: [
      {
        id: "disc",
        label: "your God of War: Ghost of Sparta disc image (.iso or .chd)",
        role: "game",
        formats: [{ type: "file", extensions: ["iso", "chd"] }],
      },
    ],

    start: {
      program: ["GoWLauncher.exe"],
      args: ["--play", "gos"],
    },

    prepare: {
      program: ["GoWLauncher.exe"],
      args: ["--build", "gos"],
      label: "Building the game from your disc (a few minutes; the first time also downloads about 250 MB of build tools)",
      timeout: 7200,
      events: "lines",
      error_prefix: "ERROR: ",
      // Yes to "Download the portable build tools now?": pressing Set up is the player's yes.
      stdin: "y\n",
      config_first: true,
      rebuild_on_update: true,
      // The build tools' downloads, for the meter: their lines reach Catridge in blocks (the frozen launcher's output to a
      // pipe is buffered). `toolchain.py` `PORTABLE` (names, sizes) and `download_archive`: `<root>/<dir>.zip.part` while it
      // downloads, `<root>/<dir>/.complete` once unpacked (the download removed), the root being `build/toolchain` in the
      // data folder (`TOOLCHAIN_DIR`).
      download_label: "Downloading the build tools (once)",
      downloads: [
        {
          file: "{install}/GoW_PSP_data/build/toolchain/llvm-mingw.zip.part",
          done: "{install}/GoW_PSP_data/build/toolchain/llvm-mingw/.complete",
          bytes: 190836485,
        },
        {
          file: "{install}/GoW_PSP_data/build/toolchain/cmake.zip.part",
          done: "{install}/GoW_PSP_data/build/toolchain/cmake/.complete",
          bytes: 54400562,
        },
        {
          file: "{install}/GoW_PSP_data/build/toolchain/ninja.zip.part",
          done: "{install}/GoW_PSP_data/build/toolchain/ninja/.complete",
          bytes: 291570,
        },
      ],

      steps: [
        {
          all: ["downloading "],
          label: "Downloading the build tools (once)",
          weight: 3,
        },
        {
          all: ["unpacking the build sources"],
          label: "Unpacking the game's build files",
          weight: 0.5,
        },
        {
          all: ["-DGOW_TOOLS_ONLY=ON"],
          label: "Building the disc reader",
          weight: 1.5,
        },
        {
          all: ["--decrypt-eboot"],
          label: "Reading your disc",
          weight: 0.5,
        },
        {
          all: ["--recomp"],
          label: "Translating the game's code",
          weight: 2,
        },
        {
          all: ["-DGAME="],
          label: "Getting the build ready",
          weight: 0.5,
        },
        {
          all: ["--build", "_full"],
          label: "Compiling the game",
          weight: 8,
        },
      ],
    },

    config: [
      {
        id: "main",
        format: "json",
        file: [
          { path: "{install}/build/launcher.json", if: "{install}/build/launcher.json" },
          { path: "{install}/GoW_PSP_data/build/launcher.json" },
        ],
        game_path: "disc/gos",
        // The game it opens on, the disc's own id (a European disc's too), and no update check (Catridge updates the release).
        always: { game: "\"gos\"", "disc_ids/gos": "\"{game_id}\"", check_updates: "false" },
        new: { settings_version: "2" },
      },
    ],

    settings: [
      // Settings from `DEFAULTS`, `ALLOWED`, `BOOLS` and `play_command` (v1.6.0): res_scale 1, 2, 3, 4, 6, 8 (×480×272),
      // msaa 1, 2, 4, 8 and fxaa, aniso 1–16, fps 60, 120, 144, 165, 240, 1000 (unlimited), aspect native, 21:9, 32:9, 4:3,
      // vsync, hdr, show_fps, language en, fr, es (the game's text and voices), rumble.
      {
        id: "fullscreen",
        label: "Window",
        help: "Full screen, or a window. F11 switches in the game too.",
        choices: [
          { label: "Full screen", set: { fullscreen: "true" } },
          { label: "Windowed", set: { fullscreen: "false" } },
        ],
        defaults: { fullscreen: "true" },
      },
      {
        id: "resolution",
        label: "Resolution",
        help: "The size the game draws in. The PSP's own is 480x272.",
        choices: [
          { label: "960x544", set: { res_scale: "2" } },
          { label: "1440x816", set: { res_scale: "3" } },
          { label: "1920x1088 (1080p)", set: { res_scale: "4" } },
          { label: "2880x1632", set: { res_scale: "6" } },
          { label: "3840x2176 (4K)", set: { res_scale: "8" } },
          { label: "480x272 (original)", set: { res_scale: "1" } },
        ],
        defaults: { res_scale: "2" },
      },
      {
        id: "aa",
        label: "Anti-aliasing",
        help: "Smooths jagged edges. MSAA costs more the higher it goes; FXAA is cheap and a little softer.",
        choices: [
          { label: "Off", set: { msaa: "1", fxaa: "false" } },
          { label: "MSAA 2x", set: { msaa: "2", fxaa: "false" } },
          { label: "MSAA 4x", set: { msaa: "4", fxaa: "false" } },
          { label: "MSAA 8x", set: { msaa: "8", fxaa: "false" } },
          { label: "FXAA", set: { msaa: "1", fxaa: "true" } },
        ],
        defaults: { msaa: "1", fxaa: "false" },
      },
      {
        id: "aniso",
        label: "Texture filtering",
        help: "Keeps textures sharp at an angle.",
        choices: [
          { label: "Off", set: { aniso: "1" } },
          { label: "4x", set: { aniso: "4" } },
          { label: "8x", set: { aniso: "8" } },
          { label: "16x", set: { aniso: "16" } },
        ],
        defaults: { aniso: "1" },
      },
      {
        id: "fps",
        label: "Frame rate",
        help: "The game was made for 60.",
        choices: [
          { label: "60", set: { fps: "60" } },
          { label: "120", set: { fps: "120" } },
          { label: "144", set: { fps: "144" } },
          { label: "165", set: { fps: "165" } },
          { label: "240", set: { fps: "240" } },
          { label: "Unlimited", set: { fps: "1000" } },
        ],
        defaults: { fps: "60" },
      },
      {
        id: "aspect",
        label: "Aspect ratio",
        help: "Widescreen like the PSP, or wider for an ultrawide screen.",
        choices: [
          { label: "Original (16:9)", set: { aspect: "\"native\"" } },
          { label: "21:9", set: { aspect: "\"21:9\"" } },
          { label: "32:9", set: { aspect: "\"32:9\"" } },
          { label: "4:3", set: { aspect: "\"4:3\"" } },
        ],
        defaults: { aspect: "\"native\"" },
      },
      {
        id: "vsync",
        label: "V-Sync",
        help: "Waits for the display, so the picture never tears.",
        choices: [{ label: "Off", set: { vsync: "false" } }, { label: "On", set: { vsync: "true" } }],
        defaults: { vsync: "false" },
      },
      {
        id: "hdr",
        label: "HDR",
        help: "For an HDR display with HDR turned on in Windows.",
        choices: [{ label: "Off", set: { hdr: "false" } }, { label: "On", set: { hdr: "true" } }],
        defaults: { hdr: "false" },
      },
      {
        id: "show_fps",
        label: "Frame rate counter",
        help: "In the corner. F3 switches it in the game too.",
        choices: [{ label: "Off", set: { show_fps: "false" } }, { label: "On", set: { show_fps: "true" } }],
        defaults: { show_fps: "false" },
      },
      {
        id: "language",
        label: "Game language",
        help: "The game's text and voices.",
        choices: [
          { label: "English", set: { language: "\"en\"" } },
          { label: "French", set: { language: "\"fr\"" } },
          { label: "Spanish", set: { language: "\"es\"" } },
        ],
        defaults: { language: "\"en\"" },
      },
      {
        id: "rumble",
        label: "Controller rumble",
        choices: [{ label: "On", set: { rumble: "true" } }, { label: "Off", set: { rumble: "false" } }],
        defaults: { rumble: "true" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start (`fullscreen`, a JSON bool; F11 switches in the game).
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { fullscreen: "true" }, false: { fullscreen: "false" } },
    },
  ],
});
