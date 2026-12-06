// Leonida: a static recompilation of the Xbox Series version of Grand Theft Auto VI (1.0.2.1) into a native PC
// program, built from the player's own copy. https://github.com/ItsNotRexed/Leonida (GPL-3.0-or-later, LICENSE).
// Catridge only downloads and runs its releases.
//
// NOT READY YET (checked 2026-11-23, commit 3faac55): the README says the game doesn't boot, and the project has
// published no release. Until it does, the page shows `not_ready` and "No release on this channel yet", Install
// stays off, and nothing is downloaded. Everything below is ready for the first release, and written from the
// current source so it is easy to correct: docs/LEONIDA.md says what to check and change when one appears.
//
// From the source at 3faac55 (not run: the user has no copy of the game):
// - the build: `python -I make_game.py --game <folder> --out <folder>` (make_game.py docstring and `main`); with
//   `--game` given it asks nothing (`choose_game` only runs without it); `--work` defaults to `<out>/work`.
//   Build.bat is the same script with a `pause` at the end, so Catridge runs make_game.py itself, hidden.
// - its lines: `HH:MM:SS  <stage>: <text>` (`log`), stages check, shaders, assets, runtime, pipelines (`STAGES`);
//   errors `ERROR: <text>` on stderr (`fail`). Every stage skips work already done, so a stopped build resumes.
// - space: `MIN_FREE_GB` = shaders 30 + assets 300 on the work folder's drive (`preflight`, which also refuses to
//   start without it); the README says about 350 GB for the full build.
// - what the build needs (`preflight`, README "Prerequisites"): see [[requirements]] below.
// - the copy: the folder that holds `MicrosoftGame.Config` and the `.rpf` archives, version 1.0.2.1, recognised by
//   the sizes of `MicrosoftGame.Config`, `Catalog000.bin` and `appdata0.rpf` (`PROBES`, `game/xbox-1.0.2.1.json`).
//   A packaged `.xvc` container can't be used (the project never decrypts).
// - after the runtime stage: `gta6rt.exe`, `gta6rt_tls_host.dll` and `game_path.txt` in `--out` (`runtime`,
//   `RUNTIME_FILES`); the game is started with `gta6rt --run <exe>` (runtime/README.md), the exe being
//   `game_scarlett_master.exe` in the copy (`expected_exe` in game/xbox-1.0.2.1.json).
// - saves: `%LOCALAPPDATA%\Leonida\saves`, or `LEONIDA_SAVE_DIR` (docs/saves.md, `xgameruntime_gamesave.cpp`).

catridge.recomp({
  id: "leonida",
  name: "Leonida",
  game: "Grand Theft Auto VI",
  console: "xboxseries",
  summary: "Grand Theft Auto VI (Xbox Series version) rebuilt as a native PC game from your own copy. Early: it doesn't boot yet.",
  homepage: "https://github.com/ItsNotRexed/Leonida",
  license: "GPL-3.0",
  not_ready: "Leonida is early: the game doesn't boot yet and there's no release to install. Catridge is set up for it: add your copy and install what the build needs now, and Install turns on when the first release is out.",
  // Each release unpacked over the same folder, so the build (hundreds of GB under `Leonida/`) survives updates.
  install: "in-place",
  // README "Prerequisites": about 350 GB free for the full build. Catridge refuses to start a build with less.
  build_space_gb: 350,
  copy_hint: "Add the folder of your own Xbox Series copy (version 1.0.2.1) with its files readable: the one holding MicrosoftGame.Config and the .rpf archives. A packaged .xvc container can't be used.",
  // The project names no title id, so the library's game is matched by its title. When the id is known (the
  // `<TitleId>` in the copy's MicrosoftGame.Config, which Catridge reads as the game's id), add it under [[games]].
  titles: ["Grand Theft Auto VI", "Grand Theft Auto 6", "GTA VI", "GTA 6"],

  releases: {
    api: "https://api.github.com/repos/ItsNotRexed/Leonida/releases",
    hosts: ["api.github.com", "github.com", ".githubusercontent.com"],
    // No release exists yet, so the file's name is a guess: the first Windows zip. Set it to the real name (with
    // `{tag}`/`{version}`) when the first release appears.
    windows_asset: "*win*.zip",
    trust: "github-digest",
    max_bytes: 2000000000,
  },

  requirements: [
    // ---- What the build needs on the PC (`make_game.py` `preflight`, README "Prerequisites") ----
    // Checked as make_game.py checks them; installed hidden from winget's community repository (ids checked in
    // github.com/microsoft/winget-pkgs on 2026-11-23), or by the project's own script.
    {
      id: "python",
      label: "Python 3.12 or newer",
      why: "Runs Leonida's builder (make_game.py).",
      url: "https://www.python.org/downloads/",
      // Build.bat tries `py` first, then `python`.
      programs: ["py", "python"],
      version_args: ["--version"],
      min_version: "3.12",
      winget: "Python.Python.3.13",
      minutes: 2,
    },
    {
      id: "git",
      label: "Git",
      why: "Fetches the rpf9-explorer part the asset export needs (`ensure_submodule`), and the LLVM sources for llvm-mc.",
      url: "https://git-scm.com/downloads",
      programs: ["git"],
      version_args: ["--version"],
      winget: "Git.Git",
      minutes: 2,
    },
    {
      id: "dotnet",
      label: ".NET 8 SDK",
      why: "Builds rpf9dump, which exports the game's assets. The .NET runtime alone isn't enough.",
      url: "https://dotnet.microsoft.com/download/dotnet/8.0",
      // `dotnet_sdk_ok`: `dotnet --list-sdks` must list an SDK 8 or newer.
      programs: ["dotnet"],
      version_args: ["--list-sdks"],
      min_version: "8",
      winget: "Microsoft.DotNet.SDK.8",
      minutes: 3,
    },
    {
      id: "vulkan",
      label: "Vulkan SDK",
      why: "Its spirv-as and spirv-val check the translated shaders; VULKAN_SDK lets the build make the pipeline checker.",
      url: "https://vulkan.lunarg.com/",
      programs: ["spirv-val"],
      variables: ["VULKAN_SDK"],
      winget: "KhronosGroup.VulkanSDK",
      minutes: 5,
    },
    {
      id: "msvc",
      label: "Visual Studio 2022 C++ tools",
      why: "Compiles Leonida's loader (scripts/build_runtime.ps1) and llvm-mc.",
      url: "https://visualstudio.microsoft.com/downloads/",
      // `visual_cpp_tools_ok`: vswhere -requires this component.
      vs_component: "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
      winget: "Microsoft.VisualStudio.2022.BuildTools",
      // The Build Tools' own switches (Visual Studio's command-line parameters): C++ workload, no questions.
      winget_args: [
        "--override",
        "--wait --quiet --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended",
      ],
      minutes: 20,
    },
    {
      id: "llvm-mc",
      label: "llvm-mc 21 with the AMDGPU target",
      why: "Disassembles the game's GPU code. The official Windows LLVM doesn't include the AMDGPU target, so Leonida's own script builds it (20 to 40 minutes, about 2 GB while it runs).",
      url: "https://github.com/ItsNotRexed/Leonida/blob/main/scripts/build_llvm_mc.ps1",
      // tools/mc_command.py: LLVM_MC, else `llvm-mc` on PATH; build_llvm_mc.ps1 installs to %USERPROFILE%\.leonida\llvm-mc
      // and sets LLVM_MC for the user. Its version output lists the registered targets (amdgcn).
      program_variable: "LLVM_MC",
      programs: ["%USERPROFILE%\\.leonida\\llvm-mc\\llvm-mc.exe", "llvm-mc"],
      version_args: ["--version"],
      min_version: "21",
      output_has: "amdgcn",
      script: { program: "scripts/build_llvm_mc.ps1" },
      needs: ["git", "python", "msvc"],
      minutes: 40,
    },
  ],

  // ---- How the release is built and started (until a release ships its own recomplauncher.json) ----
  // A draft from the source at 3faac55; docs/LEONIDA.md lists what to check against the first release.
  launch_profile: {
    format: 1,
    name: "Leonida",
    saves: ["{local}/Leonida/saves"],

    folders: {
      saves: [{ path: "{local}/Leonida/saves" }],
      logs: [{ path: "{install}" }],
    },

    inputs: [
      {
        id: "game",
        label: "your Xbox Series copy, version 1.0.2.1 (the folder holding MicrosoftGame.Config)",
        role: "game",
        formats: [{ type: "folder" }],
      },
    ],

    start: {
      program: ["Leonida/gta6rt.exe"],
      // `--game-dir` is where `GAME:` paths read from (runtime/README.md "Dry run"; documented there with --dry-run).
      args: ["--game-dir", "{input:game}", "--run", "{input:game}/game_scarlett_master.exe"],
    },

    prepare: {
      // `{requirement:python}`: the Python the requirement found.
      program: ["{requirement:python}"],
      args: [
        "-I",
        "{install}/make_game.py",
        "--game",
        "{input:game}",
        "--out",
        "{install}/Leonida",
        "--work",
        "{install}/Leonida/work",
      ],
      label: "Building the game from your copy (many hours; about 350 GB)",
      timeout: 172800,
      events: "lines",
      error_prefix: "ERROR: ",
      rebuild_on_update: true,
      done: ["{install}/Leonida/gta6rt.exe", "{install}/Leonida/gta6rt_tls_host.dll"],

      steps: [
        {
          all: ["check: "],
          label: "Checking your copy",
          weight: 1,
        },
        {
          all: ["shaders: carving"],
          label: "Reading the shaders",
          weight: 2,
        },
        {
          all: ["shaders: ", "disassembling"],
          label: "Disassembling the GPU code",
          weight: 8,
        },
        {
          all: ["shaders: translating"],
          label: "Translating the shaders (the longest step)",
          weight: 30,
        },
        {
          all: ["assets: "],
          label: "Exporting models, textures and audio",
          weight: 40,
        },
        {
          all: ["runtime: "],
          label: "Building the loader",
          weight: 5,
        },
        {
          all: ["pipelines: "],
          label: "Checking every shader on your GPU",
          weight: 8,
        },
      ],
    },
  },
});
