// LAS Recomp: a static recompilation of The Legend of Zelda: Link's Awakening (Nintendo Switch) into a native PC
// program. Release builds hold none of the game's code: it is built on the player's machine from their own unpacked
// copy. https://github.com/peiikai/LASRecomp (MIT, LICENSE). Catridge only downloads and runs its releases.
//
// Checked against tag beta_6 ("Beta 6", v0.6.0) on 2026-11-19 (not run: the user has no copy of this game):
// - releases: GitHub; the Windows file `LAS.Recomp-v<version>-windows.zip` (one top folder `LAS Recomp` with
//   `lasrecomp.exe`, `lasgen/`, `zig/`, `gamelib-src/`), trust is GitHub's own SHA-256. Nightly and test builds are
//   prereleases with other file names (`LAS.Recomp-nightly-…`, `LAS.Recomp-test-…`), so they never match;
// - the game files: an unpacked v1.0.0, v1.0.1 or v1.1.0 copy, a folder with `exefs` and `romfs` (README "Your game
//   files"). Catridge unpacks the player's .nsp (with the update beside it) into that itself (`recomps::unpack`);
// - the build without the start screen: `runtime/ui/launcher.mm` `launcher_run`, `LARECOMP_LAUNCHER_EXTRACT=<folder>`
//   ("set the game files up, log, exit"): `extract_thread` copies `exefs`/`romfs` into the data root's `extracted`
//   and builds the game code there (`build_game_code`, `runtime/gamebuild.c` `gamebuild_run`), then logs
//   `[launcher] setup: … -> READY` and exits 0 whatever happened, so only the built `extracted/lasgame.dll`
//   (`runtime/gamelib.h` `GAMELIB_NAME`, loaded from the game folder by `runtime/gamelib.c` `candidates`) says it
//   worked. That path still makes the start screen's window first (`launcher_run` calls `ui_window_init`), so
//   `LARECOMP_HIDDEN` makes it hidden (`runtime/nvn/vulkan/device.c` `ui_window_init`: `SDL_WINDOW_HIDDEN`, and no
//   full screen) and `LARECOMP_NO_USER_INPUT` keeps it from taking the focus (`SDL_HINT_WINDOW_ACTIVATE_WHEN_SHOWN`
//   off). Catridge can't hide the window itself (its thread is busy building). It prints no progress, so
//   Catridge's meter reads the files the build writes (`events = "lasrecomp"`, `recomps::events::LasWatch`);
// - play: `lasrecomp.exe --play` (`runtime/main.c`: `--play` sets `skip_launcher`, the game folder defaults to
//   `extracted` in the data root), so no start screen. A newer release needs the game code built again (the
//   library's id is checked against the build, `gamelib.c` `id_matches`), so `rebuild_on_update`;
// - the data root: `LARECOMP_DATA_ROOT` (`runtime/paths.c` `rt_paths_init`), set to Catridge's folder for the
//   project; saves in its `save/`, settings in its `larecomp.ini` (`runtime/settings.c` `settings_file`, written whole
//   by the game; the keys and values below are its `settings_save`/`settings_load`). `LARECOMP_NO_UPDATE_CHECK`
//   keeps the start screen from looking for updates (Catridge updates it);
// - the game's id: 01006bb00c6f0000 in Ryubing's title list (`src/Ryujinx.Common/TitleIDs.cs` line 42, "The Legend of
//   Zelda: Link's Awakening"); the project doesn't name it (it reads the copy's own `main.npdm`).

catridge.recomp({
  id: "lasrecomp",
  name: "LAS Recomp",
  game: "The Legend of Zelda: Link's Awakening",
  console: "switch",
  summary: "Link's Awakening rebuilt as a native PC game from your own copy.",
  homepage: "https://github.com/peiikai/LASRecomp",
  license: "MIT",
  install: "in-place",
  // Catridge's unpacked copy, LAS Recomp's own copy of it and the build (README: "a few GB").
  build_space_gb: 16,
  copy_hint: "Put your Link's Awakening .nsp (v1.0.0, or with its 1.0.1 or 1.1.0 update .nsp in the same folder) in a games folder, and add your prod.keys on the BIOS & firmware page. An unpacked copy (a folder with exefs and romfs) works too.",

  games: [
    {
      id: "01006BB00C6F0000",
      title: "The Legend of Zelda: Link's Awakening",
      version: "v1.0.0, v1.0.1 or v1.1.0",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/peiikai/LASRecomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "LAS.Recomp-v*-windows.zip",
    trust: "github-digest",
    // Beta 6's Windows zip is 101 MB.
    max_bytes: 600000000,
  },

  launch_profile: {
    format: 1,
    name: "LAS Recomp",
    saves: ["{install}/save"],

    folders: {
      saves: [{ path: "{install}/save" }],
    },

    game: {
      kind: "folder",
      label: "your Link's Awakening unpacked (exefs and romfs folders), or its .nsp",
    },

    start: {
      program: ["lasrecomp.exe"],
      args: ["--play"],
      env: { LARECOMP_DATA_ROOT: "{install}", LARECOMP_NO_UPDATE_CHECK: "1" },
    },

    prepare: {
      program: ["lasrecomp.exe"],
      label: "Building the game code from your copy (a few minutes)",
      timeout: 7200,
      env: {
        LARECOMP_DATA_ROOT: "{install}",
        LARECOMP_LAUNCHER_EXTRACT: "{game}",
        LARECOMP_NO_UPDATE_CHECK: "1",
        LARECOMP_HIDDEN: "1",
        LARECOMP_NO_USER_INPUT: "1",
      },
      done: ["{install}/extracted/lasgame.dll"],
      events: "lasrecomp",
      // Its last word on the setup, on its error output (`LARECOMP_LAUNCHER_EXTRACT`'s
      // `[launcher] setup: <job> -> READY / NOT READY`): the reason when nothing was built.
      error_prefix: "[launcher] setup: ",
      rebuild_on_update: true,
    },

    config: [
      {
        id: "main",
        format: "ini",
        file: [{ path: "{install}/larecomp.ini" }],
        // The first start's questions (the picture shape, the menu tip), answered so Play goes straight to the game; both are
        // in the in-game menu (F1 or Esc).
        ensure: { aspect_asked: "1", menu_tip_seen: "1" },
      },
    ],

    settings: [
      {
        id: "window",
        label: "Window",
        help: "Full screen fills your screen; windowed keeps a window.",
        choices: [{ label: "Windowed", set: { fullscreen: "0" } }, { label: "Full screen", set: { fullscreen: "1" } }],
        defaults: { fullscreen: "1" },
      },
      {
        id: "aspect",
        label: "Picture shape",
        help: "Original keeps the Switch's 16:9 picture. Unlocked fills wider screens.",
        choices: [
          { label: "Original", set: { aspect: "original" } },
          { label: "Unlocked", set: { aspect: "unlocked" } },
        ],
        defaults: { aspect: "unlocked" },
      },
      {
        id: "frame_rate",
        label: "Frame rate",
        help: "60 is smoother; 30 is the Switch's own; Mixed uses 60 where the game keeps up.",
        choices: [
          { label: "60", set: { fps_target: "60" } },
          { label: "Mixed", set: { fps_target: "mixed" } },
          { label: "30", set: { fps_target: "30" } },
        ],
        defaults: { fps_target: "60" },
      },
      {
        id: "upscaling",
        label: "Upscaling",
        help: "How the picture is fitted to your screen. FSR is sharper; Bilinear is softer; Automatic is your graphics card's default.",
        choices: [
          { label: "Automatic", set: { upscaler: "auto" } },
          { label: "FSR", set: { upscaler: "fsr1" } },
          { label: "Bilinear", set: { upscaler: "bilinear" } },
        ],
        defaults: { upscaler: "auto" },
      },
      {
        id: "antialias",
        label: "Anti-aliasing",
        help: "SMAA smooths jagged edges.",
        choices: [{ label: "SMAA", set: { antialias: "smaa" } }, { label: "Off", set: { antialias: "off" } }],
        defaults: { antialias: "smaa" },
      },
      {
        id: "buttons",
        label: "Button prompts",
        help: "Which buttons the game shows. Automatic follows the controller.",
        choices: [
          { label: "Automatic", set: { prompts: "auto" } },
          { label: "Nintendo", set: { prompts: "nintendo" } },
          { label: "Xbox", set: { prompts: "xbox" } },
          { label: "PlayStation", set: { prompts: "playstation" } },
        ],
        defaults: { prompts: "auto" },
      },
      {
        id: "overlay",
        label: "Frame rate counter",
        help: "The frame rate in a corner of the screen.",
        choices: [
          { label: "Off", set: { show_fps: "off" } },
          { label: "Top left", set: { show_fps: "top_left" } },
          { label: "Top right", set: { show_fps: "top_right" } },
        ],
        defaults: { show_fps: "off" },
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
