# Catridge recomp plugins: the whole API

A recomp plugin is one JavaScript file that tells Catridge everything about one recompiled game (a console game
rebuilt as a native PC program): where its official releases are, how to trust them, which games it plays, and how
to build, start and set it up. Catridge reads it; the player never edits the project's own files.

This manual is written so a person, or an AI chat helping them, can write a working plugin from it alone.

---

## 1. Where the file goes (tell the player this)

**Easiest: paste it into Catridge.** Open Catridge, then Settings, then the Recompiled games tab.
- **New project:** press **Add your own plugin**, paste the code and press **Save**.
- **Changing a project Catridge already has:** open that project's card, press **Plugin**, then the **Code** tab.
  Paste over the code and press **Save**.

Catridge checks the code as it's pasted or typed (the line under it says whether it runs) and again before it keeps it. If something is wrong, it says what, and nothing is saved.

**Or save the file yourself:**

1. Name it after the plugin's `id`, ending in `.js`. Example: `id: "my-port"` means the file is `my-port.js`.
   If the name and the id don't match, Catridge leaves the file out.
2. Put it in the `recomp-plugins\mine` folder inside Catridge's data folder:
   - By default that is `%APPDATA%\app.catridge.desktop\recomp-plugins\mine\my-port.js`, which is
     `C:\Users\<you>\AppData\Roaming\app.catridge.desktop\...`.
   - If the player moved Catridge's data folder (Settings, then Storage, shows where it is),
     `%APPDATA%\app.catridge.desktop\location.json` has a `dataDir` line. The file goes in
     `<dataDir>\recomp-plugins\mine\`, for example `E:\Emulation\Saves\recomp-plugins\mine\my-port.js`.
   - Make the `mine` folder if it isn't there. The Plugin panel's **Show folder** button opens it.
3. Open (or reopen) Settings, then Recompiled games. Catridge sees new, changed or removed files there, with no
   restart needed.

**What happens then:**
- A plugin of the player's always wins over the published plugin with the same `id`, whatever the versions.
  It also replaces a RecompLauncher listing with the same id or homepage.
- **Use the published plugin again** (in the Plugin panel) deletes the player's copy and goes back to the published
  one. Deleting the file by hand does the same.
- When the published plugin gets a newer version after the player's edit, the Plugin panel says so.

---

## 2. The file

```js
// Comments are fine. Say where each value comes from (the project's README, a source file and line).
catridge.recomp({
  id: "my-port",                       // letters, digits, - and _ only; also the file's name
  name: "My Port",                     // the project's name
  game: "The Game",                    // the console game it plays
  console: "ps3",                      // see the list below
  summary: "One sentence about what it is.",
  homepage: "https://github.com/owner/repo",
  license: "MIT",
  games: [{ id: "BLUS12345", title: "The Game", version: "USA disc" }],
  releases: {
    api: "https://api.github.com/repos/owner/repo/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    windows_asset: "MyPort-{version}-windows-x64.zip",
    trust: "github-digest",
    max_bytes: 2000000000,
  },
  launch: { args_after: [] },          // optional: how it starts (section 5)
  hooks: {                             // optional (section 6)
    pickAsset(input)    { return null; },
    fixProfile(input)   { return input.text; },
    launch(input)       { return null; },
    listReleases(input) { return []; },  // only with releases.kind: "custom"
  },
});
```

**Rules:**
- The file must call `catridge.recomp({...})` exactly once.
- Everything except `hooks` must be plain data: strings, numbers, true/false, arrays and objects.
- It runs in a sandbox that has only the JavaScript language itself. There are no files, network, processes, timers
  or `require`, and loops and recursion are capped. Code outside `hooks` runs every time the plugin is read, so keep
  it to building the object.
- The file can be at most 1 MB.
- Unknown fields are ignored. A field with the wrong type makes the plugin fail to load. The line under the code says which field.

**Console ids:** `ps1` `ps2` `ps3` `ps4` `ps5` `psp` `xbox` `x360` `xboxseries` `gc` `wii` `wiiu` `switch`
`switch2` `nds` `3ds`

---

## 3. Fields

### Required

| field | what |
|---|---|
| `id` | The project's id. It is the file name too. |
| `name` | The project's name, as its page shows it. |
| `game` | The game's name. |
| `console` | The console the game is from (ids above). |
| `summary` | One sentence for its card. |
| `homepage` | The project's page (its repository). |
| `license` | The project's license (`MIT`, `GPL-3.0`…). |
| `releases` | Where the releases are and how they're trusted (section 4). |

A plugin that starts from a RecompLauncher listing needs none of these: see `extends` (section 7).

| field | what |
|---|---|
| `extends` | A RecompLauncher listing's id (`rl-…`, as its page shows it). The plugin starts from everything the listing says and how Catridge installs it; it writes only what it changes. It takes the listing's place. |
| `replaces` | `["rl-…"]`: listings this plugin stands for (shown instead of them; their installs and saves move to it). A listing with the same id, homepage or GitHub repository is replaced anyway. |

### Which games it plays

| field | what |
|---|---|
| `games` | `[{ id, title, version? }]`: each game (and each release of it) by the id Catridge reads from the player's copy. That is a Switch program id (`0100…`), an Xbox 360 title id (`4D5307E6`), or a PS3/PS2/PSP disc serial (`BLUS30001`, `SLUS-20946`). The project is offered only for these games. |
| `titles` | Titles the game goes by, for a project that names no id: a library game on the same console with one of these titles uses it. |
| `program_ids` | Older spelling of `games` (ids only). |
| `copy_hint` | How the player adds their copy to the library, shown when there's none yet. |

### How it's installed

| field | what |
|---|---|
| `install` | How it's installed. `"builders"` (the default): each release in `builders/<tag>`, and the game is built into Catridge's folder for the project (`{install}`). `"in-place"`: every release unpacked over the same `app` folder, which is `{install}` (for projects that keep saves beside the program). `"releases"`: each release in `releases/<tag>`, saves in `{data}`, backups before every risky step (needs `manifest`). |
| `manifest` | With `install: "releases"`: the release's manifest file name. |
| `one_channel` | `true`: only the newest stable release is offered; the player picks no channel. |
| `portable_files` | Empty files made in `{install}` after each install (such as `portable.txt`). |
| `build_space_gb` | About how much free space a build needs, in GB. |
| `not_ready` | Text shown instead of Install for a project with nothing playable yet. |
| `preferred` | `true`: suggested over the console's emulator the first time the player presses Play. |

### How it builds and starts (the profile)

Each release normally ships a profile, `recomplauncher.json`, in RecompLauncher's format (format 1). It says how to
build (`prepare`), start (`start`), which settings the game has (`config`, `settings`) and where saves are (`saves`).
- `prepare.done` lists files that exist once the build has finished. If they aren't all there after a build, Catridge
  reports "finished without building the game".
- `start.program` is the game's program. `start.args` are its arguments.
- Placeholders in paths: `{install}` (the project's folder; for `builders`, a release's own folder is checked too),
  `{data}`, `{cache}`, `{local}` (`%LOCALAPPDATA%`), `{config}` (`%APPDATA%`), `{home}`, `{documents}`, `{game}` (the
  player's copy), `{game_id}`, `{input:<id>}`.

| field | what |
|---|---|
| `profile` | The profile's file name inside a release (default `recomplauncher.json`). |
| `launch_profile` | A whole profile written here, for releases that ship none. |
| `own_profile` | `true`: use `launch_profile` even when the release ships its own. |
| `profile_fix` | Changes to the release's profile: `{ start_program: [...], start_args: [...], rebuild_on_update: bool, done: [...], config_formats: { "<config id>": "ini-grouped" } }`. `done` is used only when the profile names none. |
| `path_fixes` | `{ "wrong text": "right text" }`: replaced in the profile's text before it's read (longest first). Use it for paths an older release names wrongly. |
| `setup` | `{ label, program: [...], args: [...], done: [...] }`: a setup step that opens the project's own window, for a project with no windowless build. Only its `done` files say it finished. |
| `home` | `{ marker, marker_text, variable, portable_variable? }`: a builder that keeps its tools in a home folder it's told about through `variable`. Catridge makes one inside its own folder, with a `marker` file reading `marker_text`. |
| `requirements` | What the build needs installed on the PC (Python, an SDK…), checked and installed from the project's card. Copy the shape from a shipped plugin that has them. |
| `unpacked` | `{ exefs, romfs }`: where the build leaves the game's own files unpacked, relative to the project's folder. |
| `mods_dir` | Where the game reads mods, relative to the project's folder. |

### Settings, saves and extras

| field | what |
|---|---|
| `extra_settings` | Settings the game has that its profile doesn't list: `[{ id, after?, label, help?, choices: [{ label, set: { key: value } }], defaults? }]`. |
| `catridge_map` | Catridge's own settings written into the game's settings file before each start: `[{ key, when: "always" \| "set", values: { "<Catridge value>": { key: value } }, numeric? }]` (`numeric`: a number setting scaled into the game's key; copy it from a shipped plugin). |
| `discord_off` | `{ key: value }` written while Catridge's own Discord status is on, so the game's own is off. |
| `save_import` | `[{ from: "<emulator id>", path, to }]`: saves an emulator keeps that the project reads too. `path` is relative to the emulator's data folder (`*` matches any one folder, `{serial}` is the game's id); `to` uses the profile's placeholders. |
| `shared_save` | The game's console save, shared with other projects of the same game. Copy the shape from `longshot.js` or `rekarina.js`. |
| `amiibo` | `{ folder, variable?, hint }`: where the game reads amiibo dumps from (`{localappdata}` allowed). |
| `launch` | Changes to how the game starts (section 5). |

---

## 4. `releases`

| field | what |
|---|---|
| `kind` | Where the list comes from. `"github"` (the default: GitHub, Forgejo, Gitea), `"gitlab"` (GitLab's releases API), `"custom"` (any page, read by your `listReleases` hook, section 6), or `"list"` (the releases written in `list`, no network). |
| `api` | The release list's address. GitLab: `https://gitlab.com/api/v4/projects/<owner>%2F<repo>/releases`. With `custom`, the first page your hook reads. Not used with `list`. GitHub: `https://api.github.com/repos/<owner>/<repo>/releases`. Forgejo/Gitea: `https://<host>/api/v1/repos/<owner>/<repo>/releases`. Catridge reads more pages until it finds a stable release, and every page for Pick a release. |
| `hosts` | Hosts downloads may come from. GitHub: `["api.github.com", "github.com", ".githubusercontent.com"]` (a leading `.` means any subdomain). |
| `windows_asset` | The Windows download's file name. `{tag}` is the release's tag, `{version}` is the version in the tag (`v1.2.0` and `launcher-v1.2.0` both give `1.2.0`), and `*` matches anything. Case doesn't matter. |
| `windows_asset_older` | Names older releases used, tried when `windows_asset` matches nothing, so older releases stay installable after a rename. |
| `trust` | How a download is checked. Every download is checked against a SHA-256, and one that doesn't match is refused. `"github-digest"`: GitHub's own SHA-256 of each file. `"sha256"`: the SHA-256 the list gives for each file (a `list`, your `listReleases` hook, or `pins`). `"sums"`: a checksum list published beside the files (needs `sums`). `"signed-sums"`: a checksum list signed by the project (needs `sums`, `signature`, `keys`). |
| `pins` | `{ "<file name>": "<sha256>" }`: the SHA-256 of files the source gives none for. Checked first with any `trust`; if the source gives a different one, the install stops. |
| `list` | With `kind: "list"`: `[{ tag, channel?, published?, notes?, files: [{ name, url, size?, sha256? }] }]`, newest first. `channel` is `"stable"` (default), `"candidate"` or `"nightly"`. |
| `sums` | With `sums` or `signed-sums`: the checksum list's file name (sha256sum format), e.g. `SHA256SUMS`. |
| `signature` | Its signature's file name, e.g. `SHA256SUMS.sig`. |
| `keys` | The project's public keys. ECDSA P-256 as base64 SubjectPublicKeyInfo (the default), or Ed25519 as 64 hex digits. |
| `signature_kind` | `"p256-der-base64"` (default) or `"ed25519-hex"`. |
| `nightly_prefix` | Tags starting with this are nightly builds (e.g. `"nightly-"`). Other pre-releases are release candidates; the rest are stable. |
| `max_bytes` | The most a download may be, in bytes. |

The player can also pick any single release by hand (Pick a release, on the project's card). That uses the same
`windows_asset`, `pickAsset` and trust rules.

---

If a project's releases can't be reached (its host is down, or it moved), Catridge installs the copy in its own
weekly backup of the project's releases instead, checked against the same SHA-256. A plugin doesn't need to do anything
for that.

---

## 5. `launch`: how the game starts

Everything here is optional. Text may use the profile's placeholders (`{install}`, `{game}`, `{data}`, …). A program or
folder that isn't a full path is in the release's folder.

| field | what |
|---|---|
| `program` | Start this program instead of the profile's. |
| `args` | Replace all the arguments. |
| `args_before` / `args_after` | Arguments put before / after the profile's (and the player's settings). |
| `remove_args` | Arguments left out (exact text), e.g. a `--launcher` flag that opens a menu. |
| `env` | `{ NAME: "value" }` environment variables. An empty value removes one. |
| `cwd` | The working folder. |
| `wrapper` | `["program", "arg", …]`: start the game through this program; the game's program and arguments follow. |
| `before` / `after` | `[{ program, args?, cwd?, wait? }]`: programs run before the game starts and after it ends, with no window. `wait` (default `true`) waits for each to end, up to two minutes. |
| `priority` | `"idle"`, `"below_normal"`, `"normal"`, `"above_normal"` or `"high"`. |
| `real_folders` | `true`: the game uses the player's own AppData, Documents and temp folders. By default every game (and its builder) gets its own, in Catridge's folder (`recomps/<id>/user`), so its saves and settings never land anywhere else; files a game left in the player's folders before are copied in once, the originals kept. |

```js
launch: {
  args_after: ["--fullscreen"],
  env: { DXVK_HUD: "fps" },
  before: [{ program: "{install}/tools/patch.exe", args: ["--apply"] }],
  priority: "above_normal",
},
```

The `launch` hook (section 6) runs after this and has the last word.

---

## 6. Hooks

Hooks are functions under `hooks`. Each gets one value and returns one value. They run in the same sandbox.

**`pickAsset(input)`: which file is the Windows build.**
- `input` is `{ tag: "v1.2.0", names: ["MyPort-1.2.0-linux.zip", "MyPort-1.2.0-win.zip", ...] }`.
- Return one of the names, or `null` to fall back to `windows_asset`.
- Asked first, for every release.

```js
pickAsset(input) {
  return input.names.filter(function (n) { return /win(dows)?[-_]?x?64.*\.zip$/i.test(n); })[0] || null;
}
```

**`fixProfile(input)`: change the release's profile before Catridge reads it.**
- `input` is `{ text: "<recomplauncher.json as text>" }`, after `path_fixes`.
- Return the new text. Return `null` to leave it as it is.
- Use it when a release's profile is wrong and you can't wait for a new release.

Example: Catridge says a build "finished without building the game" because the profile's `prepare.done` names a
file the build doesn't write. Point it at what the build really writes:

```js
fixProfile(input) {
  var p = JSON.parse(input.text);
  if (p.prepare) p.prepare.done = ["{install}/builds/default/longshot_build.json"];
  return JSON.stringify(p);
}
```

**`launch(input)`: change the start, just before the game starts.**
- `input` is `{ program, args: [...], env: { NAME: "value" }, cwd, game_id }`, after `launch` (section 5). `game_id` is
  the game's id (e.g. a Switch title id) or `null`.
- Return the parts to change (any of `program`, `args`, `env`, `cwd`, `priority`), or `null` to leave it.
- `env` you return replaces the whole environment list, so change `input.env` and return it.

```js
launch(input) {
  if (input.game_id === "0100000000010000") input.args.push("--widescreen");
  return { args: input.args };
}
```

**`listReleases(input)`: read releases from any page** (`releases.kind: "custom"`).
- `input` is `{ url, page, text, json }`: the page's address, which page this is (from 1), its text, and the text read
  as JSON (`null` when it isn't JSON).
- Return `[{ tag, channel?, published?, notes?, files: [{ name, url, size?, sha256? }] }]`, newest first, or
  `{ releases: [...], next: "<address of the next page>" }` to read more pages (up to 12).
- Downloads come only from `hosts`. Use `trust: "sha256"` with the checksums you return, `pins`, or `"sums"`.

```js
// A project that publishes a JSON file of its builds.
listReleases(input) {
  return input.json.builds.map(function (b) {
    return { tag: b.version, channel: b.beta ? "candidate" : "stable", published: b.date,
             files: [{ name: b.file, url: "https://example.org/dl/" + b.file, sha256: b.sha256 }] };
  });
}
```

---

## 7. Changing a project Catridge already has

1. Open the project's card, then **Plugin**.
2. **Fields** shows every value as a form. Change what you need and press **Save**. The project's hooks are kept.
3. **Code** shows the whole file. Copy it, change anything (hooks included), paste it back and press **Save**.
   The `id` has to stay the same.
4. **Use the published plugin again** undoes it.

A RecompLauncher listing has no plugin of its own: **Plugin** on its card starts one that `extends` it. **Fields**
saves only what you changed; in **Code**, add what you need on top:

```js
catridge.recomp({
  extends: "rl-example",
  launch: { remove_args: ["--launcher"] },
  hooks: { fixProfile(input) { return input.text.replace("\"windowed\": true", "\"windowed\": false"); } },
});
```

---

## 8. Checklist before handing a plugin to someone

- [ ] `catridge.recomp({...})` is called once, and `id` is letters, digits, `-` and `_`.
- [ ] The file is named `<id>.js`. Section 1 says where it goes.
- [ ] `releases.api` opens in a browser and lists releases.
- [ ] `windows_asset` (with `{tag}`/`{version}`/`*`) matches the Windows file in the newest release and in older ones,
      or `windows_asset_older` covers them.
- [ ] `trust` is `github-digest` for GitHub releases. For anything else, every file has a SHA-256: from the list, your
      `listReleases` hook, `pins`, or a checksum list (`sums`, best signed: `signed-sums`).
- [ ] `hosts` includes every host the download redirects through.
- [ ] `games` lists the right ids, or `titles` the game's names.
- [ ] Every value says where it came from (a comment citing the project's README or source).
- [ ] It doesn't download or point to the game, BIOS, firmware or keys. Catridge never does, and the player uses
      their own copy.
