// God of War PSP, Chains of Olympus: a static recompilation of God of War: Chains of Olympus (PSP) into a native PC
// program, built from the player's own disc image.
// https://github.com/DrummingBird1/gow-psp-recomp (GPL-3.0, LICENSE). Catridge only downloads and runs its releases.
// Its sibling `gow-gos.toml` is the same release for Ghost of Sparta; each has its own folder.
//
// Its releases are one launcher window (GoWLauncher.exe, a frozen Python program) that builds the game and starts it;
// Catridge runs the same launcher without its window, the way its own command line does. Checked against release
// v1.6.0 (`tools/launcher.pyw` `VERSION = "1.6.0"`, `tools/toolchain.py`, `runtime/rt_host.c`) on 2026-11-18:
// - releases: GitHub; the Windows file `GoW_PSP_Launcher-v<version>.zip` (one top folder `GoW_PSP` with
//   GoWLauncher.exe and README.txt), no recomplauncher.json, so the profile is written here; trust is GitHub's own
//   SHA-256 of the zip (RecompLauncher's catalog lists the same digest);
// - the launcher keeps everything it writes in `GoW_PSP_data` beside the exe (`data_root`; `build/launcher.json` beside
//   the exe instead for a v1.0.0 folder), settings in `build/launcher.json` (`CONFIG`, a JSON object, `load_config`
//   merges it over `DEFAULTS` and puts any value outside `ALLOWED` back);
// - build: `GoWLauncher.exe --build coo` (`main`: "build without the window", `run_build`): the disc image is
//   `disc.coo` in launcher.json (`check_disc`), a non-US disc's id goes in `disc_ids.coo` (`load_config`, `game_id`;
//   `REGIONAL`), the first build asks on the console whether to download the portable build tools (about 246 MB,
//   llvm-mingw, CMake, Ninja from their official releases, pinned SHA-256: `toolchain.PORTABLE`, `ensure`,
//   `ask_console` reads a line from a non-console input; "y" is yes, anything else no). Its steps print as
//   `> <command>` lines (`run_command`), downloads as `  <dir>: NN% (…)`, errors as `ERROR: …` (`toolchain.ERROR`), and
//   it ends with `built <exe>`; exit code 0 done, 1 failed. A build stamps `build/runtime_coo.txt`; a launcher of
//   another version refuses to play an older build until built again (`build_is_current`, `start_game`);
// - play: `GoWLauncher.exe --play coo` (`start_game`): starts the built game with the saved settings and waits for it,
//   no launcher window (`cli_streams`); the game quits on the window's close (`SDL_EVENT_QUIT`, `rt_host.c` `pump`), the
//   quit box is only on Esc;
// - saves: `build/ms0/PSP/SAVEDATA` (`GAMES["coo"]["ms0"]`; `runtime/rt_savedata.c` `savedata_root`);
// - the game's ids: UCUS98653 (US), UCES00842 (Europe, `REGIONAL`; "not tested on these discs by us").

catridge.recomp({
  id: "gow-coo",
  name: "God of War PSP: Chains of Olympus",
  game: "God of War: Chains of Olympus",
  console: "psp",
  summary: "Chains of Olympus rebuilt as a native PC game from your own disc, with 4K, MSAA, HDR and high frame rates.",
  homepage: "https://github.com/DrummingBird1/gow-psp-recomp",
  license: "GPL-3.0",
  install: "in-place",
  // The build folders and the portable build tools (about 550 MB unpacked), with room to spare.
  build_space_gb: 3,
  copy_hint: "Your US or European disc image of God of War: Chains of Olympus (.iso or .chd).",

  games: [
    {
      id: "UCUS-98653",
      title: "God of War: Chains of Olympus",
      version: "US disc",
    },
    {
      id: "UCES-00842",
      title: "God of War: Chains of Olympus",
      version: "European disc (not tested by the project yet)",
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
    name: "God of War PSP: Chains of Olympus",
    saves: ["{install}/GoW_PSP_data/build/ms0/PSP/SAVEDATA"],

    folders: {
      saves: [{ path: "{install}/GoW_PSP_data/build/ms0/PSP/SAVEDATA" }],
      logs: [{ path: "{install}/GoW_PSP_data/build" }],
    },

    inputs: [
      {
        id: "disc",
        label: "your God of War: Chains of Olympus disc image (.iso or .chd)",
        role: "game",
        formats: [{ type: "file", extensions: ["iso", "chd"] }],
      },
    ],

    start: {
      program: ["GoWLauncher.exe"],
      args: ["--play", "coo"],
    },

    prepare: {
      program: ["GoWLauncher.exe"],
      args: ["--build", "coo"],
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
        game_path: "disc/coo",
        // The game it opens on, the disc's own id (a European disc's too), and no update check (Catridge updates the release).
        always: { game: "\"coo\"", "disc_ids/coo": "\"{game_id}\"", check_updates: "false" },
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
