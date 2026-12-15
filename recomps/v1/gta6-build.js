// Catridge Build (GTA VI; called "friends build" until 2026-12-11): one channel that always installs the release the owner publishes as the newest on
// github.com/exacting-hook/americas-builds (public; the repo's own pages never name the game, by the owner's wish). Each release is a compiled PC compatibility build (Vodka, larp…) with
// the owner's mods and defaults, run against the player's own Xbox Series copy of Grand Theft Auto VI (1.0.2.1).
// Catridge only downloads, checks and runs the releases; the player's copy stays where it is, read only.
//
// The contract with the repo that makes the releases is its docs/CATRIDGE-PACKAGE.md ("GTA VI build package for
// Catridge", 2026-12-11); Catridge's side of it, and what Catridge decided where it was open, is docs/GTA6_BUILD.md.
// Everything below is from that spec:
// - releases: tag `v<pack>` (semver), the newest one is the channel; the Windows file `americas-build-<pack>-win64.zip`
//   (one top folder `gta6-build/`; the source is `americas-build-<pack>-source.zip`, not downloaded); GitHub's per-asset SHA-256 digest is the trust.
// - each release keeps its own folder (`install: "releases"`): `{install}` is the release, `{data}` and `{cache}` are
//   Catridge's folders for the project outside every release, so updates never touch saves, settings or shaders.
// - `gta6-build.json` in the release (format 1): build family, layout of saves and settings under `{data}`, how to
//   carry them from another family (larp ↔ Vodka), the first-start notice, every file's SHA-256.
// - the game's id is `<TitleId>` in the copy's `MicrosoftGame.Config` (Microsoft's GDK game config, which Catridge
//   reads for every Xbox Series folder, `library::formats::xbox::gdk_config`): 7952987A.
// - how the build starts, its settings and saves come from the release's own `recomplauncher.json`.
//
// v1.0.0 (Vodka 0.5.5) published 2026-12-11; installed through Catridge from the real API (`real_gta6_build_install`).

catridge.recomp({
  id: "gta6-build",
  name: "Catridge Build",
  game: "Grand Theft Auto VI",
  console: "xboxseries",
  summary: "Grand Theft Auto VI from your own Xbox Series copy, run by the PC build the owner compiled, with the owner's mods and settings. Updates when the owner publishes one, and asks first.",
  homepage: "https://github.com/exacting-hook/americas-builds",
  license: "GPL-3.0",
  install: "releases",
  manifest: "gta6-build.json",
  one_channel: true,
  games: [{ id: "7952987A", title: "Grand Theft Auto VI", version: "Xbox Series 1.0.2.1" }],
  copy_hint: "Drag the folder of your own Xbox Series copy (version 1.0.2.1) onto Catridge: the one with game_scarlett_master.exe and MicrosoftGame.Config in it, or one of those two files. It stays where it is; nothing is copied.",

  releases: {
    api: "https://api.github.com/repos/exacting-hook/americas-builds/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "americas-build-{version}-win64.zip",
    trust: "github-digest",
    max_bytes: 4000000000,
  },
});
