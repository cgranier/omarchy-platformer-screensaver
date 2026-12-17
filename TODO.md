# Omarchy Platformer Screensaver — Roadmap & TODO

## Planned Tasks
- [ ] **1. Create Git repository**
  - Initialize repo in `/home/carlos/Work/omarchy-platformer-screensaver`, add `.gitignore` and `LICENSE`, make initial clean commit, and push to remote when ready.
- [ ] **2. Create distribution-ready copy**
  - Clean packaging layout (install/uninstall script and optional Arch `PKGBUILD` for `/usr/share/omarchy-platformer-screensaver` + `/usr/bin/omarchy-platformer-screensaver`), zero hardcoded user paths, and dependency metadata (`quickshell`, `qt6-declarative`).
- [ ] **3. Wire up as default Omarchy screensaver**
  - Shadow or integrate with `omarchy-launch-screensaver` (plus verify clean wake/stop integration with `omarchy.idle`'s `screensaverStopProcess` and Omarchy's menu entry).
- [ ] **4. Repo README with multi-theme screenshots**
  - Capture crisp screenshots across several Omarchy themes (e.g. `tokyo-night`, `catppuccin`, `catppuccin-latte`, `gruvbox`, `everforest`, `flexoki-light`) and showcase all stages, enemies, controls, and install instructions.
- [ ] **5. More levels + Procedural Random Level Creator**
  - **Underwater Reef (`1-5: DEEP KERNEL`)** — buoyant low-gravity swimming physics, bubble streams, jellyfish glitches, sinking anchor clocks.
  - **Outer Space (`1-6: ZERO-G ORBIT`)** — low-gravity moon leaps, floating `omarchy` asteroid platforms, meteor clock shards, laser satellites.
  - **Crystal Caverns (`1-7: ROOT CAVERN`)** — stalactite hazards, glowing theme-colored crystals, minecart/moving lifts, subterranean bugs.
  - **Procedural / Endless Level Generator** — deterministic seedable generator (`--random` / `--seed N` / endless mode) that composes valid `omarchy` letter platforms, springs, moving lifts, enemies, and clocks so the screensaver never gets repetitive!

## 6. Additional Improvements & Polish Ideas
- [ ] **Saved Speedrun Best Times** — persist per-stage fastest `INSTALL` times to `~/.local/state/omarchy-platformer-screensaver/scores.json` so your personal records carry across runs.
- [ ] **Optional Retro Chiptune SFX in `--play` mode** — silent by default for screensaver mode, optional `--sound` (WebAudio/QtMultimedia synth beeps for jump, bug squash, coin/pkg pickup, boss hit, stage clear).
- [ ] **Playable Mode Extras** — selectable character color/hat styles, lives/heart counter (or pure speedrun timer mode), and a pause/stage-select overlay (`Esc` menu vs instant quit toggle).
- [ ] **More Bosses & Stage Mechanics** — crumbling legacy-config blocks, icy low-friction ledges, warp pipes between O-Maze chambers, and a Space/Underwater mini-boss.
- [ ] **Ultra-wide & Portrait Monitor Layouts** — verify and tune HUD spacing and camera framing on ultrawide (`21:9`/`32:9`) and vertical monitors.
- [ ] **Live Theme Hot-Swap Polish** — verify seamless palette transitions while running when `omarchy theme set <name>` fires in the background.
