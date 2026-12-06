// Savage Wind: a static recompilation of The Legend of Zelda: Breath of the Wild (Nintendo Switch,
// version 1.9.0) into a native PC program, built from the player's own extracted copy.
// https://github.com/Revivedx/SavageWindRecomp (MIT, LICENSE). Catridge only downloads and runs its releases.
//
// Checked against the project on 2026-11-16 (commit 3a98ae85, release v0.6.0-alpha.6):
// - releases: GitHub, all marked pre-release (alphas); the Windows file `SavageWind-<version>-windows.zip`
//   (one top folder, `Savage Wind/`) with a `.sig` beside it (its format isn't documented, so trust is
//   GitHub's own SHA-256 of the zip);
// - the release ships `recomplauncher.json` (format 1): `game.kind = "folder"` (the folder with exefs and
//   romfs, and aoc1/aoc2 if the player has the DLC), `prepare` = `savagewind.exe --prepare --game {game}`,
//   `start` = `savagewind.exe --game`, settings in `{install}/savagewind.ini` while `savagewind.exe` is in
//   `{install}`, saves in `{install}/save`;
// - README "Updating": "extract the new zip over the old folder … Your game files, saves and settings stay",
//   and "Saves are in the `save` folder … next to `savagewind.exe` on Windows": so `install = "in-place"`;
// - the game: Breath of the Wild 1.9.0 (README; the profile's `game.label`). The project never names the
//   program id (its runtime reads it from the copy's `main.npdm`); it is 01007ef00011e000 in Ryubing's own
//   title list, `src/Ryujinx.Common/TitleIDs.cs` line 41 ("The Legend of Zelda: Breath of the Wild"), commit
//   6af327bd of https://git.ryujinx.app/Ryubing/Ryujinx.
// - Saves from an emulator: docs/saves.md documents Wii U / Cemu imports only (a Wii U game in Catridge), so
//   none is offered from Ryubing.

catridge.recomp({
  id: "savagewind",
  name: "Savage Wind",
  game: "The Legend of Zelda: Breath of the Wild",
  console: "switch",
  summary: "Breath of the Wild rebuilt as a native PC game from your own extracted copy.",
  homepage: "https://github.com/Revivedx/SavageWindRecomp",
  license: "MIT",
  install: "in-place",
  // README "Get started": about 20 GB of free disk space.
  build_space_gb: 20,
  copy_hint: "Add the folder that holds its exefs and romfs folders (version 1.9.0, with aoc1 and aoc2 if you have the DLC) to one of your game folders.",

  games: [
    {
      id: "01007EF00011E000",
      title: "The Legend of Zelda: Breath of the Wild",
      version: "1.9.0, extracted (exefs and romfs; aoc1 and aoc2 for the DLC)",
    },
  ],

  releases: {
    api: "https://api.github.com/repos/Revivedx/SavageWindRecomp/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "SavageWind-{version}-windows.zip",
    trust: "github-digest",
    // The Windows zip is about 125 MB.
    max_bytes: 600000000,
  },

  catridge_map: [
    // Catridge's own settings, before each start: the release profile's `window` setting (`fullscreen` 0/1 with
    // `fullscreen_mode` auto/borderless/exclusive) and `vsync` (fast/on/adaptive/off) in `savagewind.ini`
    // (v0.6.0-alpha.6's recomplauncher.json).
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { fullscreen: "1", fullscreen_mode: "auto" }, false: { fullscreen: "0" } },
    },
    {
      key: "video.vsync",
      when: "set",
      values: { true: { vsync: "on" }, false: { vsync: "off" } },
    },
  ],
});
