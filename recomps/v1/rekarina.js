// Rekarina: a static recompilation of The Legend of Zelda: Ocarina of Time (Nintendo Switch 2 version) into a native
// PC program, built from the player's own .nup dump. https://rekarina.dev, source https://git.rekarina.dev/rekarina/rekarina
// (GPL-3.0). Catridge only downloads and runs its releases.
//
// How to check the player's copy, build, start and configure the game comes from the `recomplauncher.json` at the top
// of each release (the repository's, copied in by `tools/make_rekarina_release.py`), so an update that changes those
// needs no Catridge release.
//
// Checked against the project on 2026-12-03 (main at 186441c7, release v2.0.8):
// - releases: Forgejo's API `/api/v1/repos/{owner}/{repo}/releases`, tags `v<version>`; per release
//   `Rekarina-Setup-<version>-windows.zip` (the setup folder in one top folder: Rekarina-Launcher.exe, python/, llvm/,
//   bin/, runtime/, recomp/, tools/, installer/, recomplauncher.json), `Rekarina.exe` (the same as one program),
//   `SHA256SUMS` (sha256sum format) and `SHA256SUMS.sig`: an Ed25519 signature over SHA256SUMS as 128 hex digits
//   (`tools/release_sign.py`), checked against `installer/update.py` SIGNING_KEYS (the first signs releases, the second
//   is the project's offline spare);
// - the profile names `{data}`, RecompLauncher's `recompdata` folder inside the install (`recomps::DATA_DIR`): the setup
//   (`installer.oot`, run by the release's own Python with `--progress-lines`) builds the game into `{data}/game`, the
//   game keeps its settings (`rekarina.ini`), saves (`profile/`), logs and mods beside its `Rekarina.exe` there, so an
//   update unpacks over the same folder (`in-place`) and never touches them (README "Saves and settings live in the
//   game folder and survive updates and rebuilds");
// - Rekarina.exe drops the console Windows gives it (`runtime/main.c` main, `plat_console_release`), and with
//   RECOMPLAUNCHER=1, which Catridge sets as RecompLauncher does, skips its own update check and notice
//   (`runtime/update_note.c` line 169).

catridge.recomp({
  id: "rekarina",
  name: "Rekarina",
  game: "The Legend of Zelda: Ocarina of Time",
  console: "switch2",
  summary: "Ocarina of Time (Nintendo Switch 2 version) rebuilt as a native PC game from your own copy. Shares its saves with Longshot.",
  homepage: "https://rekarina.dev",
  license: "GPL-3.0",
  install: "in-place",
  // README "System requirements": 30 GB free on an SSD (the game, its shader caches and the build).
  build_space_gb: 30,
  copy_hint: "Drop its .nup file on this window, or put it in one of your game folders. Rekarina reads it where it is, so keep it there.",

  games: [
    // The game Rekarina rebuilds: base 1.0.0 with update 1.1.1 (README "What you need"), checked by the profile's
    // `nup_build_id = "e0f3ccfa"`: the same program and build Longshot takes, so the same library game plays with either.
    {
      id: "0400486024DEC000",
      title: "The Legend of Zelda: Ocarina of Time",
      version: "Nintendo Switch 2 version, update 1.1.1 (build e0f3ccfa)",
    },
  ],

  releases: {
    api: "https://git.rekarina.dev/api/v1/repos/rekarina/rekarina/releases",
    trust: "signed-sums",
    hosts: ["git.rekarina.dev"],
    windows_asset: "Rekarina-Setup-{version}-windows.zip",
    sums: "SHA256SUMS",
    signature: "SHA256SUMS.sig",
    signature_kind: "ed25519-hex",
    keys: [
      "3d2c5774c8f60fc0067af2a9f51480a7ca11f29f01c71bfdca15abbc5426a2e5",
      "e69d2622597a0ceb2cd48cf44b1db3f424518329f67e7a2bcdb7b4656858c646",
    ],
    // The setup zip is about 160 MB.
    max_bytes: 600000000,
  },

  // Changes to the release's profile:
  // - `start.program` lists the launcher window (`Rekarina-Launcher.exe`) after the built game, for RecompLauncher to open
  //   when there's no game yet; Play only ever starts the game;
  // - the setup runs again after an update (RecompLauncher runs it after every new release; it rebuilds only what the
  //   update changed and ends "progress 1 Already built" when nothing did, `installer/progress_lines.py`), and has
  //   worked only when the game is there;
  // - `rekarina.ini`'s "[sections] only group" (`runtime/cfg.c`: a key is the same in any section, the later line wins).
  profile_fix: {
    start_program: ["recompdata/game/Rekarina.exe"],
    rebuild_on_update: true,
    done: ["{data}/game/Rekarina.exe"],
    config_formats: { main: "ini-grouped" },
  },

  // The console save (`installer/saves.py`, `runtime/fs_host.c`): `profile/save/<account>/` with account.sav, option.sav and
  // slot_00..slot_05 (caption.sav, progress.sav each), the account's 16 bytes in `profile/account.uid` (the folder's name
  // is the high half then the low half, each a little-endian u64 in hex). Commits the running game hasn't swapped in yet
  // wait in `profile/save-tx/ready-<n>` (the highest is the newest, `_newest_commit`); an import sets save-tx aside with
  // the save (`_set_aside`). The same files as Longshot's (`PORTS`: "Their save is <install>/user/save/<account>/, the
  // same files as ours"). A new account file gets Longshot's account, so the folders agree.
  shared_save: {
    family: "oot-switch2",
    accounts: "app/recompdata/game/profile/save",
    account_file: "app/recompdata/game/profile/account.uid",
    account_default: "5a3c9e1f0b7d24680000000000000001",
    newer: { dir: "app/recompdata/game/profile/save-tx", prefix: "ready-" },
  },

  catridge_map: [
    // ---- Catridge's own settings, applied before each start (see longshot.toml) ----
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { fullscreen: "1" }, false: { fullscreen: "0" } },
    },
  ],

  // Written while Catridge's own Discord status is on.
  discord_off: {
    discord_rpc: "0",
  },
});
