// Recompia: a static recompilation of Pokémon Pokopia (Nintendo Switch 2) into a native PC program, built from the
// player's own decrypted .nup. https://github.com/Dittobyte/Recompia (GPL-3.0). Catridge only downloads and runs its releases.
//
// Listed on recomplauncher.com, where this plugin replaces the listing (same homepage) only to start the game without
// Recompia's own launcher window. The id stays `rl-recompia`, the listing's, so an install made from the listing, its
// build and its saves carry over. Checked against release v0.25.3 (2026-12-12), run on the player's own copy:
// - releases: GitHub; the Windows file `Recompia-<version>-windows-x64.zip` (about 200 MB), trust is GitHub's own SHA-256;
// - the release ships `recomplauncher.json` (format 1): its `game` input (no role, so the game, as RecompLauncher's
//   `inputs.rs` reads it) is the .nup; `prepare` = `Recompia.exe --set-up --dump={input:game} --dlc={input:dlc1}`, done
//   when `build/done.json` and `shader_cache/spirv/results.tsv` exist; settings in `controls.ini` (`display/window_mode`
//   windowed/borderless/exclusive, `display/vsync` 0/1) and `pkp.ini`; saves in `{install}/save`;
// - its `start` is `Recompia.exe` with no arguments, which opens the launcher window ("Without a mode the launcher opens
//   its window, which checks for updates", `Recompia.exe --help`). `--play` "starts singleplayer without the window and
//   returns the game's exit code": it reads the dump folder the setup saved in `RECOMPLAUNCHER_DATA/launcher.json`
//   (Catridge sets that to `{install}/recompdata`), then starts `pkp.exe --log pkp.log` (the game's one window,
//   "Recompia"). Seen on 2026-12-12: the game's own opening notice, no other window.
// - the game: program 0400A3A01EE4C000, version 3.0.0 (the profile's input label; 2.0.1a "also works").

catridge.recomp({
  id: "rl-recompia",
  name: "Recompia",
  game: "Pokémon Pokopia",
  console: "switch2",
  summary: "Pokémon Pokopia (Nintendo Switch 2) rebuilt as a native PC game from your own decrypted .nup.",
  homepage: "https://github.com/Dittobyte/Recompia",
  license: "GPL-3.0",
  install: "in-place",
  // The build unpacks the .nup (about 8 GB) beside the game and adds the built game and its shader cache.
  build_space_gb: 20,
  copy_hint: "Drop its decrypted .nup file (version 3.0.0) on this window, or put it in one of your game folders.",

  games: [
    {
      id: "0400A3A01EE4C000",
      title: "Pokémon Pokopia",
      version: "3.0.0, one decrypted .nup",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/Dittobyte/Recompia/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "Recompia-{version}-windows-x64.zip",
    trust: "github-digest",
    max_bytes: 800000000,
  },

  // Play starts the game, never the launcher window.
  profile_fix: {
    start_args: ["--play"],
  },

  catridge_map: [
    // Catridge's own settings, before each start (the release profile's `window_mode` and `vsync` in `controls.ini`).
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { "display/window_mode": "borderless" }, false: { "display/window_mode": "windowed" } },
    },
    {
      key: "video.vsync",
      when: "set",
      values: { true: { "display/vsync": "1" }, false: { "display/vsync": "0" } },
    },
  ],
});
