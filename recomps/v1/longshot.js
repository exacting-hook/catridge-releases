// Longshot: a static recompilation of The Legend of Zelda: Ocarina of Time (Nintendo Switch 2
// version) into a native PC program, built from the player's own copy.
// https://git.magicbean.dev/MagicBeanDev/Longshot (GPL-3.0). Catridge only downloads and runs its
// releases.
//
// Only where releases are and how to trust them lives here. How to check the player's copy,
// build, start and configure the game comes from the `recomplauncher.json` inside each release,
// so a Longshot update that changes those needs no Catridge release.
//
// Checked against the project on 2026-11-16 (commit 71b1edd8, release v3.0.0-rc.5):
// - releases: Forgejo's API `/api/v1/repos/{owner}/{repo}/releases`; files
//   `LongshotBuilder-<tag>-windows-x64.zip`, `SHA256SUMS` (sha256sum format) and `SHA256SUMS.sig`
//   (base64 of a DER ECDSA P-256 signature over SHA256SUMS: `scripts/release.py` `sign`/`verify`);
// - the signing key: `scripts/release_keys.json` (the launcher's `Core/ReleaseTrust.cs`);
// - tags: `vX.Y.Z` stable, `vX.Y.Z-rc.N` release candidates (marked pre-release), `nightly-<n>-<commit>`
//   built after every change (README "Release channels");
// - the builder's portable home: a folder with a `.longshot-portable` file reading
//   "Longshot Builder portable home v1", passed as LONGSHOT_SETUP_BASE with LONGSHOT_BUILDER_PORTABLE=1
//   (`builder/LongshotBuilder/BuilderHome.cs`), so its tools stay in Catridge's data folder.

catridge.recomp({
  id: "longshot",
  name: "Longshot",
  game: "The Legend of Zelda: Ocarina of Time",
  console: "switch2",
  summary: "Ocarina of Time (Nintendo Switch 2 version) rebuilt as a native PC game from your own copy.",
  homepage: "https://git.magicbean.dev/MagicBeanDev/Longshot",
  license: "GPL-3.0",
  // About this much free space while building (README "What you need": about 60 GB).
  build_space_gb: 60,
  copy_hint: "Drop its .nup file on this window, or put it in one of your game folders. Its romfs and exefs folders work too, inside a folder named Switch 2.",
  // Mods (README "Mods"): `mods/<name>/romfs/...` in the game folder; a folder whose name starts with
  // `-` or `_` is off; the one whose path sorts last (ignoring case) wins a shared file.
  mods_dir: "Longshot/mods",
  // Suggested over the emulator on the first Play (the user's call, 2026-11-19).
  preferred: true,
  // Releases up to v3.0.0-rc.5 name the game folder `{home}/Games/Longshot` in their profile, while
  // the builder, with Catridge's portable home, builds into `<home's parent>/Longshot` = `{install}/Longshot`
  // (`nx2/make_game.py`, `--prepare`: `a.out` from LONGSHOT_SETUP_BASE). Fixed upstream (RecompLauncher
  // issue 215, `tests/test_recomplauncher_json.py` `test_builds_into_the_launchers_game_folder`: every
  // path is `{install}/Longshot`), so later releases don't contain the old path.
  path_fixes: {
    "{home}/Games/Longshot": "{install}/Longshot",
  },

  games: [
    // The game's program id (README "What you need": program 0400486024DEC000, update v131072, build
    // e0f3ccfa). A library game with this id plays through this project.
    {
      id: "0400486024DEC000",
      title: "The Legend of Zelda: Ocarina of Time",
      version: "Nintendo Switch 2 version, update v131072 (build e0f3ccfa)",
    },
  ],

  // After a build, the game's own files as read from the .nup (`nx2/make_game.py`: `kept` =
  // `<out>/.longshot_exefs`, `romfs` = `<out>/romfs`, with `<out>` the game folder). Eden NX2 plays
  // a .nup from these.
  unpacked: {
    exefs: "Longshot/.longshot_exefs",
    romfs: "Longshot/romfs",
  },

  // The console save (`host/nn_fs.c`, commit b4d56f52, 2026-12-03): the committed save is `<user>/save/<account>/`, the
  // running game's working copy `<user>/save-work/<account>`, made again from the committed one at each start, after a
  // pending commit's journal (`save-work/<account>.journal`, `.journal.tmp`) is replayed over the committed save
  // (`save_mount`); so a save that comes in sets those aside. The account is fixed: `host/nn_applet.c` line 294
  // `user_uid = {1, 0x5a3c9e1f0b7d2468}`, the folder `5a3c9e1f0b7d24680000000000000001`. Rekarina keeps the same files.
  shared_save: {
    family: "oot-switch2",
    accounts: "Longshot/user/save",
    account: "5a3c9e1f0b7d24680000000000000001",
    pending: [
      "Longshot/user/save-work/{account}",
      "Longshot/user/save-work/{account}.journal",
      "Longshot/user/save-work/{account}.journal.tmp",
    ],
    // v4.0.0 on: the same files under the profile folder the release's `recomplauncher.json` passes (`--profile
    // {config}/Longshot`), listed in its `saves` (tag v4.0.0: `host/nn_fs.c` `save_mount`: `<saves>/save/<account>`,
    // `<saves>/save-work/<account>` and its journal; `host/longshot_profile.h` `LONGSHOT_PROFILE_SAVES` = "saves").
    relocated: [
      {
        accounts: "{config}/Longshot/saves/save",
        pending: [
          "{config}/Longshot/saves/save-work/{account}",
          "{config}/Longshot/saves/save-work/{account}.journal",
          "{config}/Longshot/saves/save-work/{account}.journal.tmp",
        ],
      },
    ],
  },

  releases: {
    api: "https://git.magicbean.dev/api/v1/repos/MagicBeanDev/Longshot/releases",
    trust: "signed-sums",
    hosts: ["git.magicbean.dev", "git-cdn.magicbean.dev"],
    // `{tag}` is the release's tag. Releases from v4.0.0 on (checked 2026-12-06: v4.0.0 and nightly-1227-568c1307) name
    // the file `longshot-builder-<tag>-windows-x64-recomplauncher.zip` (`Longshot.exe` and `recomplauncher.json`, listed
    // and signed in `SHA256SUMS` with the same key); up to v3.0.0-rc.5 it was `LongshotBuilder-<tag>-windows-x64.zip`.
    // The old name wasn't found in the new releases, so no new Longshot release was offered.
    windows_asset: "longshot-builder-{tag}-windows-x64-recomplauncher.zip",
    windows_asset_older: ["LongshotBuilder-{tag}-windows-x64.zip"],
    sums: "SHA256SUMS",
    signature: "SHA256SUMS.sig",
    // Base64 SubjectPublicKeyInfo (ECDSA P-256). A new key from the project goes in beside the old one.
    keys: [
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE5PKAyo4V9MLugswS3bMuUstnNAeNqaQBHbrDfpyhHu58osA/N8hEFI7WXqMwFh1oUFYfLaCe+AkTQ5IlTWirCQ==",
    ],
    nightly_prefix: "nightly-",
    // A builder zip is about 50 MB.
    max_bytes: 500000000,
  },

  // The builder's home (`builder/LongshotBuilder/BuilderHome.cs`): Catridge makes it inside its own folder.
  home: {
    marker: ".longshot-portable",
    marker_text: "Longshot Builder portable home v1",
    variable: "LONGSHOT_SETUP_BASE",
    portable_variable: "LONGSHOT_BUILDER_PORTABLE",
  },

  // Amiibo (`host/nn_nfp.c`, 2026-11-28, commit a67aafb8, lines 64-80): the game reads NFC tag dumps from LONGSHOT_NFC_DIR,
  // else `%LOCALAPPDATA%/Longshot/nfc`:`.bin` dumps of an NTAG215 (540 bytes; 532 and 572 too) or Flipper Zero `.nfc` files,
  // tapped from the in-game Insert menu's NFC tab. It never writes them (its own data goes in `user/nfc`). Older builds
  // (such as nightly-763) don't read the folder.
  amiibo: {
    folder: "{localappdata}/Longshot/nfc",
    variable: "LONGSHOT_NFC_DIR",
    hint: "Put your amiibo dumps here: .bin files (540 bytes) or Flipper Zero .nfc files. In the game, open the Insert menu's NFC tab and pick one to tap it. Older Longshot builds don't read this folder, so update if they don't show up.",
  },

  extra_settings: [
    // ---- Settings beyond the release's recomplauncher.json ----
    // Rows of Longshot's in-game menu its profile doesn't list, from `gpu/vk/vk_menu.cpp` (commit 71b1edd8): the row table
    // (Upscaler line 1458, Fullscreen 1487, V-Sync 1489, Game frame rate cap 1474, Discord status 1606) and `ini_key()` (line
    // 2127): fixed keys for some rows (`opts.dlss` -> `dlss`, `opts.vsync` -> `vsync`, `opts.fps_cap` -> `frame_rate_cap`), the
    // row's name in lower case with underscores for the rest. Values: the Upscaler's `ur::` enum (`gpu/vk/upscaler_rows.h` line
    // 21; one this PC can't run falls back to the game's own, line 134), `tx_vsync` (line 1202), `tx_fps_cap` (line 159).
    // A setting with the same id in a release's profile wins over these.
    {
      id: "upscaler",
      after: "resolution",
      label: "Upscaler",
      help: "What scales the 3D up to the output resolution. A choice this PC can't run uses the game's own instead.",
      choices: [
        { label: "Game's own", set: { dlss: "0" } },
        { label: "NVIDIA DLSS", set: { dlss: "1" } },
        { label: "NVIDIA DLAA", set: { dlss: "2" } },
        { label: "AMD FSR 3.1", set: { dlss: "3" } },
        { label: "AMD FSR 4", set: { dlss: "4" } },
        { label: "AMD FSR 4 Native AA", set: { dlss: "5" } },
        { label: "Off (no upscaling)", set: { dlss: "6" } },
        { label: "Intel XeSS", set: { dlss: "7" } },
        { label: "Intel XeSS Native AA", set: { dlss: "8" } },
      ],
      defaults: { dlss: "0" },
    },
    {
      id: "vsync",
      after: "fullscreen",
      label: "V-Sync",
      help: "Whether a frame waits for the display's refresh before it is shown.",
      choices: [
        { label: "Auto", set: { vsync: "0" } },
        { label: "On", set: { vsync: "1" } },
        { label: "Off", set: { vsync: "2" } },
      ],
      defaults: { vsync: "0" },
    },
    {
      id: "fps_cap",
      after: "pacing",
      label: "Frame rate cap",
      help: "Limits the frames the game renders; generated frames come on top. Past 60 is experimental: some cutscenes and bosses can misbehave.",
      choices: [
        { label: "30", set: { frame_rate_cap: "-1" } },
        { label: "60 (the console's)", set: { frame_rate_cap: "0" } },
        { label: "90", set: { frame_rate_cap: "1" } },
        { label: "120", set: { frame_rate_cap: "2" } },
        { label: "144", set: { frame_rate_cap: "3" } },
        { label: "165", set: { frame_rate_cap: "4" } },
        { label: "240", set: { frame_rate_cap: "5" } },
        { label: "Uncapped", set: { frame_rate_cap: "6" } },
      ],
      defaults: { frame_rate_cap: "0" },
    },
    {
      id: "discord",
      label: "Discord status",
      help: "Longshot's own \"Playing Longshot\" status. Catridge turns it off while Catridge's Discord status is on, so there aren't two.",
      choices: [{ label: "Off", set: { discord_status: "0" } }, { label: "On", set: { discord_status: "1" } }],
      defaults: { discord_status: "1" },
    },
  ],

  catridge_map: [
    // ---- Catridge's own settings, applied before each start ----
    // `when = "always"`: every start. `when = "set"`: only when the player changed it in Catridge (for all consoles, for
    // Switch 2, or for this game), so a choice made in Longshot's own settings isn't overwritten by Catridge's default.
    // Every pair must be one of the settings' choices (or a numeric key a setting has), or it isn't written.
    {
      key: "video.fullscreen",
      when: "always",
      values: { true: { fullscreen: "1" }, false: { fullscreen: "0" } },
    },
    {
      key: "video.vsync",
      when: "set",
      values: { true: { vsync: "1" }, false: { vsync: "2" } },
    },
    // Catridge's AMD FSR is Longshot's FSR 3.1; Off leaves the picture to the game's own scaling.
    {
      key: "video.upscaler",
      when: "set",
      values: { fsr: { dlss: "3" }, off: { dlss: "0" } },
    },
    {
      key: "video.sharpness",
      when: "set",
      numeric: { key: "sharpness", step: 10, min: 0, max: 100 },
    },
  ],

  // Written while Catridge's own Discord status is on.
  discord_off: {
    discord_status: "0",
  },
});
