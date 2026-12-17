# Omarchy Platformer Screensaver — Roadmap & TODO

## Planned Tasks
- [x] **1. Create Git repository**
  - Initialized repo in `/home/carlos/Work/omarchy-platformer-screensaver` with `.gitignore`, `LICENSE`, and `gitex` remote (`ssh://git@gitex/carlos/platformer.git`).
  - *(Note: Push via `git push -u gitex main` from a shell with SSH agent active; GitHub public repo ready whenever you'd like to create it.)*
- [x] **2. Create distribution-ready copy**
  - Added `install.sh`, `uninstall.sh`, desktop entry (`Omarchy Platformer`), symlink-aware `launch.sh` (supporting repo, `~/.local/share`, and `/usr/share`), and `packaging/PKGBUILD`.
- [x] **3. Wire up as default Omarchy screensaver**
  - Installed via `./install.sh --set-default` shadowing `~/.local/bin/omarchy-launch-screensaver`.
- [x] **4. Repo README with multi-theme screenshots**
  - Captured 8 screenshots across 8 Omarchy themes (`tokyo-night`, `catppuccin`, `catppuccin-latte`, `gruvbox`, `everforest`, `ethereal`, `kanagawa`, `flexoki-light`) in `docs/screenshots/` and embedded them in `README.md`.
- [x] **5. More levels + Procedural Random Level Creator**
  - Added `1-5 DEEP KERNEL` (Underwater + swim physics + bubbles + jellyfish + anchor clocks), `1-6 ZERO-G ORBIT` (Space + low-G + meteor clocks + laser satellites), `1-7 ROOT CAVERN` (Caverns + crystals + dropping stalactites), and seeded Procedural Random Level Generator (`--random`, `--seed N`, `G` key).
- [x] **6. Additional improvements**
  - Persistent per-stage speedrun records (`~/.local/state/omarchy-platformer-screensaver/scores.json`), stage intro title cards, live theme hot-swap polling in windowed/play mode, multi-monitor distinct starting stages, and `Omarchy Platformer` desktop launcher entry.

## Future Ideas (Optional Next Wave)
- [ ] Optional retro chiptune SFX toggle (`--sound`) for `--play` mode
- [ ] Extra bosses for Underwater & Space biomes
- [ ] Selectable hero palettes / hats in `--play` mode
- [x] Publish public GitHub repo (`cgranier/omarchy-platformer-screensaver`) and tag `v1.0.0`
