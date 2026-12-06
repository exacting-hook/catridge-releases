// DKB Recomp: a static recompilation of Donkey Kong Bananza (Nintendo Switch 2) into a native PC program, built on
// the player's PC from their own copy. https://github.com/Lucas-blip-png/dkb-pc-recomp (GPL-3.0-or-later; the files
// that came from TotK Recomp are MIT). Catridge only downloads and runs its releases.
//
// Built on TotK Recomp (README), so Catridge runs its builder the way it runs TotK Recomp's (`totk-recomp.toml`),
// without the setup window. Read at release v0.5.1 (tag commit 44ba6b1, `VERSION` 0.5.1) on 2026-11-20:
// - releases: GitHub; the Windows file `DKB-Setup-<version>+<commit>-windows.zip` (`tools/make_release.py --game dkb
//   --zip`, `docs/installer.md` "Release layout": one top folder with `python/`, `installer/`, `llvm/`, `runtime/`,
//   `tools/`, `bin/` with the prebuilt shader translator), about 130 MB; trust is GitHub's own SHA-256. The release also
//   carries `DKB-Launcher.exe` (the project's own updater window) and `dkb-release.txt`; Catridge uses neither.
// - the zip's own `recomplauncher.json` (`tools/release/recomplauncher-windows.json`) builds with `DKB-Setup.exe
//   --prepare` and plays with `DKB-Setup.exe --play`, which starts `pythonw`, which starts `dkb.exe` with its console
//   window (`console` defaults to 1, `runtime/cfg.c`), and has no settings. So `own_profile`: Catridge runs the same
//   builder directly and starts `dkb.exe` itself (`docs/recomp-launcher.md` "For launcher authors": "Start `dkb`
//   (`dkb.exe` on Windows) from its own folder").
// - the builder: `python\python.exe -m installer` (`installer/cli.py` `main`): `--source PATH` (a `.nup`/`.nx` file, or
//   a folder with `exefs/` and `romfs/` in it, `source_inputs`), `--dest DIR` (the install folder; empty, or one this
//   setup made: running it again resumes or updates it and keeps `profile/` and `dkb.ini`), `--dlss accept` and
//   `--fsr4 accept` (fetch NVIDIA's DLSS DLL or AMD's FSR 4 DLLs after their licences are accepted, `installer/dlss.py`,
//   `installer/fsr4.py`). No keys: the copy is already decrypted. JSON events on stdout (`installer/events.py`, the
//   same as TotK Recomp's), worded from `installer/text/en.json`; exit codes 0 done, 1 failed, 2 bad command line,
//   3 cancelled. Only the game's 1.0.0 and 3.2.0 ExeFS are taken, each pinned by SHA-256
//   (`tools/data/expected-dkb100.json`, `expected-dkb458752.json`); anything else stops at the check step.
// - the game: `dkb.exe` in the install folder (`installer/guilogic.py` `play_command`); `--set KEY=VALUE` gives a
//   `dkb.ini` key a value for that run only (`runtime/main.c` line 635, `cfg_set_arg`); settings in `dkb.ini` beside
//   it (`runtime/cfg.c` `find_ini`), keys case-insensitive, `[sections] only group lines` (`totk.ini.example`, shipped
//   as `dkb.ini.example`), values from the table in `runtime/cfg.c`; saves in `profile/` beside it (`runtime/main.c`
//   `portable_paths`); log `logs/dkb.log`.
// - mods: loose files in one `mods` folder beside `dkb.exe` mirroring the RomFS (`docs/dkb-testing.md` "Mods"), not a
//   folder per mod, so Catridge's mods tab (one folder per mod, on/off by name) doesn't fit and `mods_dir` is not set.
// - the game's program id 040074A01BF12000 (`tools/data/expected-dkb100.json` `title_id`).

catridge.recomp({
  id: "dkb-recomp",
  name: "DKB Recomp",
  game: "Donkey Kong Bananza",
  console: "switch2",
  summary: "Donkey Kong Bananza (Nintendo Switch 2) rebuilt as a native PC game from your own copy.",
  homepage: "https://github.com/Lucas-blip-png/dkb-pc-recomp",
  license: "GPL-3.0",
  install: "in-place",
  own_profile: true,
  // docs/requirements.md: about 15 GB for an installed copy; the packed RomFS (9 GB) and the generated code are made
  // beside it while it builds.
  build_space_gb: 30,
  copy_hint: "Put your Donkey Kong Bananza in one of your game folders: its .nup file, or its unpacked exefs and romfs folders (1.0.0, or the 3.2.0 update).",
  // Suggested over Eden NX2 on the first Play: Eden NX2 can't start this game (its 8 GiB heap cap, see the roadmap).
  preferred: true,

  games: [
    {
      id: "040074A01BF12000",
      title: "Donkey Kong Bananza",
      version: "1.0.0, or the 3.2.0 update",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/Lucas-blip-png/dkb-pc-recomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    // The file name carries the commit after a `+` (`make_release.py` `version()`).
    windows_asset: "DKB-Setup-{version}+*-windows.zip",
    trust: "github-digest",
    max_bytes: 800000000,
  },

  launch_profile: {
    format: 1,
    name: "DKB Recomp",
    saves: ["{install}/game/profile"],

    folders: {
      saves: [{ path: "{install}/game/profile" }],
      logs: [{ path: "{install}/game/logs" }],
    },

    inputs: [
      {
        id: "base",
        label: "your Donkey Kong Bananza: its .nup (or .nx) file, or a folder with its exefs and romfs",
        role: "game",
        formats: [{ type: "file", extensions: ["nup", "nx"] }, { type: "folder" }],
      },
    ],

    // `console=0`: no console window beside the game's (`totk.ini.example` [display] `console`, `runtime/main.c` line 706).
    start: {
      program: ["game/dkb.exe"],
      args: ["--set", "console=0"],
    },

    prepare: {
      program: ["python/python.exe"],
      args: [
        "-m",
        "installer",
        "--game",
        "bananza",
        "--source",
        "{input:base}",
        "--dest",
        "{install}/game",
        "--no-update-check",
      ],
      label: "Building the game from your copy (it compiles everything on this computer and takes a while)",
      // The release's own profile allows 4 hours.
      timeout: 14400,
      events: "json",
      messages: "installer/text/en.json",
      done: ["{install}/game/dkb.exe"],

      options: [
        {
          id: "dlss",
          label: "NVIDIA DLSS",
          note: "Downloads NVIDIA's DLSS library for the game's DLSS and DLAA modes (RTX cards).",
          args: ["--dlss", "accept"],
          gpu: "nvidia",
          license: { name: "NVIDIA RTX SDK license", url: "https://github.com/NVIDIA/DLSS/blob/main/LICENSE.txt" },
        },
        {
          id: "fsr4",
          label: "AMD FSR 4",
          note: "Downloads AMD's FSR 4 libraries for the game's FSR 4 upscaler (Radeon RX 9000 cards).",
          args: ["--fsr4", "accept"],
          gpu: "amd",
          license: {
            name: "AMD FidelityFX SDK license",
            url: "https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK/blob/main/docs/license.md",
          },
        },
      ],
    },

    config: [
      {
        id: "main",
        format: "ini",
        file: [{ path: "{install}/game/dkb.ini" }],
      },
    ],

    settings: [
      // Settings from `totk.ini.example` (shipped as `dkb.ini.example`) with the values `runtime/cfg.c` accepts: [display]
      // window_mode (windowed|borderless|fullscreen), preset (custom|recommended|1..5), output_res, scene_res (auto|full),
      // upscaler (fsr|bilinear|dlss|fsr3|fsr4), dlss_mode, frame_gen, vk_present (mailbox|fifo|immediate), perf_overlay
      // (off|fps|full|breakdown|counter); [frame rate] fps_limit; [language] lang; [input] pad_layout.
      {
        id: "window",
        label: "Window",
        help: "Borderless covers the screen; Full screen switches the display to the game's own mode. F11 switches in the game too.",
        choices: [
          { label: "Windowed", set: { "display/window_mode": "windowed" } },
          { label: "Borderless full screen", set: { "display/window_mode": "borderless" } },
          { label: "Full screen", set: { "display/window_mode": "fullscreen" } },
        ],
        defaults: { "display/window_mode": "windowed" },
      },
      {
        id: "preset",
        label: "Performance preset",
        help: "Fills in resolution, upscaler and frame rate for a class of PC. Recommended picks one from your graphics memory, RAM and processor. Settings you change yourself win over it.",
        choices: [
          { label: "Custom", set: { "display/preset": "custom" } },
          { label: "Recommended", set: { "display/preset": "recommended" } },
          { label: "Minimum", set: { "display/preset": "1" } },
          { label: "Low", set: { "display/preset": "2" } },
          { label: "Medium", set: { "display/preset": "3" } },
          { label: "High", set: { "display/preset": "4" } },
          { label: "Ultra", set: { "display/preset": "5" } },
        ],
        defaults: { "display/preset": "custom" },
      },
      {
        id: "resolution",
        label: "Game resolution",
        help: "The size the game draws its picture and menus in. The 21:9 and 16:10 sizes lay the HUD out for that screen.",
        choices: [
          { label: "1080p", set: { "display/output_res": "1920x1080" } },
          { label: "1440p", set: { "display/output_res": "2560x1440" } },
          { label: "4K", set: { "display/output_res": "3840x2160" } },
          { label: "2560x1080 (21:9)", set: { "display/output_res": "2560x1080" } },
          { label: "3440x1440 (21:9)", set: { "display/output_res": "3440x1440" } },
          { label: "1920x1200 (16:10)", set: { "display/output_res": "1920x1200" } },
          { label: "2560x1600 (16:10)", set: { "display/output_res": "2560x1600" } },
        ],
        defaults: { "display/output_res": "1920x1080" },
      },
      {
        id: "scene_res",
        label: "3D resolution",
        help: "Game's own keeps its dynamic 3D resolution. Full draws the 3D at the game resolution: sharper, more work for the graphics card.",
        choices: [
          { label: "Game's own", set: { "display/scene_res": "auto" } },
          { label: "Full", set: { "display/scene_res": "full" } },
        ],
        defaults: { "display/scene_res": "auto" },
      },
      {
        id: "upscaler",
        label: "Upscaler",
        help: "What scales the 3D picture up. DLSS needs an NVIDIA RTX card and its library (a build option); FSR 4 needs AMD's libraries, otherwise FSR 3.1 runs.",
        choices: [
          { label: "Game's own", set: { "display/upscaler": "fsr" } },
          { label: "NVIDIA DLSS", set: { "display/upscaler": "dlss" } },
          { label: "AMD FSR 3.1", set: { "display/upscaler": "fsr3" } },
          { label: "AMD FSR 4", set: { "display/upscaler": "fsr4" } },
        ],
        defaults: { "display/upscaler": "fsr" },
      },
      {
        id: "dlss_mode",
        label: "Upscaler quality",
        help: "For DLSS and FSR: how much smaller the 3D is drawn before it's scaled up.",
        choices: [
          { label: "Auto", set: { "display/dlss_mode": "auto" } },
          { label: "Native (DLAA)", set: { "display/dlss_mode": "dlaa" } },
          { label: "Quality", set: { "display/dlss_mode": "quality" } },
          { label: "Balanced", set: { "display/dlss_mode": "balanced" } },
          { label: "Performance", set: { "display/dlss_mode": "performance" } },
          { label: "Ultra performance", set: { "display/dlss_mode": "ultra_performance" } },
        ],
        defaults: { "display/dlss_mode": "auto" },
      },
      {
        id: "fps_limit",
        label: "Frame rate",
        help: "The game was made for 60. Above 60 is experimental.",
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
        id: "frame_gen",
        label: "Frame generation",
        help: "Experimental: makes frames between the game's own. Needs V-Sync on Fast or Off.",
        choices: [
          { label: "Off", set: { "display/frame_gen": "off" } },
          { label: "Auto", set: { "display/frame_gen": "auto" } },
          { label: "2x", set: { "display/frame_gen": "2x" } },
        ],
        defaults: { "display/frame_gen": "off" },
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
        id: "buttons",
        label: "Controller buttons",
        help: "Auto reads Nintendo pads by position and other pads by their labels. Xbox prompts also changes the game's button prompts.",
        choices: [
          { label: "Auto", set: { "input/pad_layout": "auto" } },
          { label: "Nintendo", set: { "input/pad_layout": "nintendo" } },
          { label: "Xbox", set: { "input/pad_layout": "xbox" } },
          { label: "Xbox prompts", set: { "input/pad_layout": "xbox_prompts" } },
        ],
        defaults: { "input/pad_layout": "auto" },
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
          { label: "Polish", set: { "language/lang": "pl" } },
          { label: "Russian", set: { "language/lang": "ru" } },
          { label: "Japanese", set: { "language/lang": "ja" } },
          { label: "Korean", set: { "language/lang": "ko" } },
          { label: "Chinese (Simplified)", set: { "language/lang": "zh-Hans" } },
          { label: "Chinese (Traditional)", set: { "language/lang": "zh-Hant" } },
          { label: "Thai", set: { "language/lang": "th" } },
        ],
        defaults: { "language/lang": "en-US" },
      },
    ],
  },

  catridge_map: [
    // Catridge's own full-screen setting, before each start: borderless (the game's full screen over the desktop).
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { "display/window_mode": "borderless" }, false: { "display/window_mode": "windowed" } },
    },
    // Catridge's V-Sync and AMD FSR, only when the player set them in Catridge.
    {
      key: "video.vsync",
      when: "set",
      values: { true: { "display/vk_present": "fifo" }, false: { "display/vk_present": "immediate" } },
    },
    {
      key: "video.upscaler",
      when: "set",
      values: { fsr: { "display/upscaler": "fsr3" }, off: { "display/upscaler": "fsr" } },
    },
  ],
});
