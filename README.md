# Omarchy Platformer Screensaver

> [!TIP]
> **Looking for the full 9-game arcade pack?** This project grew into **[omarchy-arcade-screensavers](https://github.com/cgranier/omarchy-arcade-screensavers)** — featuring **Omarchy Platformer** *(now with native 8-bit chiptune soundtrack & SFX!)* plus **Hypr-Blocks** (Tiling-WM Tetris), **Kernel Flight** (2.5D retro flight sim), **O-Maze Runner** (Pac-Man), **Kernel Defenders** (Space Invaders/Galaga), **Omarchy Pinball**, **Omarchy Breakout**, **Wayland Drift** (Asteroids), and **Symlink Snake**, all with Drop-In Play, Game Vibes editions, and an automatic idle rotator!

A native Wayland screensaver **and drop-in playable retro pixel-art platformer** built for [Omarchy](https://omarchy.org/) using QtQuick Canvas.

![Live Theme-Morphing Gameplay Demo](docs/screenshots/demo.gif)

Watch an autonomous speedrunner race across architectural platforms shaped like the **Omarchy O-Maze emblem** and **`omarchy` wordmark**—stomping Linux bugs (`FIXED: segfault`, `FIXED: nvidia-dkms`, `NO MORE X11!`), collecting Arch packages (`+hyprland`, `+neovim`, `+omarchy`), fighting a clockwork boss, and outrunning Time to symbolize how fast Omarchy installs.

**Drop-In Arcade Cabinet Mode:** Walk up while the screensaver is running and press **`Space`** (or **`Enter`**) to flash **`PLAYER 1 JOINED!`** and seamlessly take control right where the AI left off (`Esc` or moving the mouse exits normally!).

Every pixel—sky, clouds, bricks, sprites, HUD, and effects—automatically adapts live to your active Omarchy theme (`~/.local/state/omarchy/current/theme/colors.toml`), supporting dark, light, and monochrome themes.

---

## Multi-Theme Showcase

| **1-1 Omarchy Skyline** (`tokyo-night`) | **1-2 O-Maze Citadel** (`catppuccin`) |
| :---: | :---: |
| ![Omarchy Skyline — Tokyo Night](docs/screenshots/skyline-tokyo-night.png) | ![O-Maze Citadel — Catppuccin](docs/screenshots/citadel-catppuccin.png) |

| **1-3 Hyper-Compile Rush** (`catppuccin-latte`) | **1-4 Beat the Clock Boss** (`gruvbox`) |
| :---: | :---: |
| ![Hyper-Compile Rush — Catppuccin Latte](docs/screenshots/sky-islands-latte.png) | ![Beat the Clock Boss — Gruvbox](docs/screenshots/boss-gruvbox.png) |

| **1-5 Deep Kernel — Underwater** (`everforest`) | **1-6 Zero-G Orbit — Space** (`ethereal`) |
| :---: | :---: |
| ![Deep Kernel Underwater — Everforest](docs/screenshots/underwater-everforest.png) | ![Zero-G Orbit Space — Ethereal](docs/screenshots/space-ethereal.png) |

| **1-7 Root Cavern — Caverns** (`kanagawa`) | **Procedural Random Stage** (`flexoki-light`) |
| :---: | :---: |
| ![Root Cavern — Kanagawa](docs/screenshots/cavern-kanagawa.png) | ![Procedural Random Stage — Flexoki Light](docs/screenshots/random-flexoki-light.png) |

---

## Features

- **7 Handcrafted Biomes + Procedural Random Stage Creator**:
  1. **`1-1 OMARCHY SKYLINE`** — Classic O-Maze start shrine & `omarchy` wordmark rooftops.
  2. **`1-2 O-MAZE CITADEL`** — Giant interconnected Omarchy O-Maze fortress towers, moving lifts, Memory-Leak Slimes, and Clock-Hand Pendulums.
  3. **`1-3 HYPER-COMPILE RUSH`** — High-altitude floating `omarchy` sky-islands over a retro circuit grid, Turbo Boost chevron pads, Kernel-Panic Sawblades, and Stopwatch Swoopers.
  4. **`1-4 BEAT THE CLOCK`** — Clockwork speedrun gauntlet ending in the **CHRONO-BEETLE Boss Arena** (3 stomps shatter the boss and unlock the golden install flag!).
  5. **`1-5 DEEP KERNEL`** — Underwater biome with buoyant low-gravity swimming, rising bubble geysers, Jellyfish Glitches, and Sinking Anchor Clocks.
  6. **`1-6 ZERO-G ORBIT`** — Low-gravity outer space asteroids with streaking Meteor Clocks and pulsing Laser Satellites.
  7. **`1-7 ROOT CAVERN`** — Crystal caverns with glowing floor crystals, wobbling ceiling stalactite traps, minecart lifts, and sawblades.
  8. **`RND #SEED`** — Deterministic seeded procedural level generator (`--random`, `--seed <N>`, or press **`G`** anytime in play mode) across all 7 biomes!
- **Game Feel & Juice**: Celeste-inspired coyote time, jump buffering, apex hang time, variable jump height, double jump / underwater swimming, turbo dash, squash & stretch, crunchy hitstop freeze frames, impact flash & shockwaves, and **`OVERCLOCKED!`** combo fever mode.
- **Drop-In Arcade Mode**: Press **`Space`** or **`Enter`** directly during the idle screensaver to flash **`PLAYER 1 JOINED!`** and play right where the AI left off—or press **`Tab`** to hand controls back to Auto-AI.
- **Live Theme Adaptation**: Reads your active Omarchy `colors.toml` & `theme.name` live (dark, light, and monochrome themes) with hot-reload support and a `--demo-themes` showcase mode.
- **Multi-Monitor Native Overlay**: Uses Quickshell `wlr-layer-shell` (`WlrLayer.Overlay`) across every monitor, starting each display on a distinct stage and dismissing cleanly on mouse move, click, scroll, or `Esc`.
- **Omarchy Game Vibes Integration**: Includes an offline single-file HTML5 build (`index.html` + `icon.svg`) with **synthesized 8-bit Web Audio chiptune SFX** (`M` to mute), Game Vibes `#palette=` theming, pause menu (`Esc`), and `Q` to return to Game Vibes—installable directly from `omarchy games vibes install` or `./install.sh`!
- **Persistent Speedrun Records**: Fastest `INSTALL` time per stage is saved to `~/.local/state/omarchy-platformer-screensaver/scores.json` (and `localStorage` in Game Vibes).

---

## Enemies & Hazards

| Enemy / Hazard | Behavior | Counter |
| :--- | :--- | :--- |
| **Code Bug** | Patrols letter roofs & ledges | Stomp or Dash (`BUG FIXED!`) |
| **Winged Glitch Bug** | Hovers in sine waves over gaps | Stomp or Dash (`PATCHED!`) |
| **Memory-Leak Slime** | Hopping oozing blob | Stomp or Dash (`MEM FREED!`) |
| **Bouncing Alarm Clock** | Bounces along platforms | Stomp to rocket upward (`SNOOZED!`) |
| **Stopwatch Swooper** | Winged clock diving from above | Stomp mid-swoop (`TIMEOUT!`) |
| **Jellyfish Glitch** | Pulses vertically underwater | Stomp or Dash (`DE-GLITCHED!`) |
| **Clock-Hand Pendulum** | Spinning radial clock firebar | Time your jump / Dash |
| **Kernel-Panic Sawblade** | Zips back and forth along rails | Jump over |
| **Sinking Anchor Clock** | Plunges on a chain & winches up | Swim past on retraction |
| **Meteor Clock & Laser Sat** | Streaking comet & vertical beam | Low-G jump / Dash |
| **Dropping Stalactite** | Shakes overhead before falling | Dash underneath |
| **CHRONO-BEETLE (Boss)** | Charges & hops across Stage 4 arena | Stomp top bell 3 times |
| **Giant Pursuing Clock** | Relentlessly chases from the left | Outrun Time! |

---

## Installation

### Requirements
- Omarchy (Arch Linux + Hyprland)
- `quickshell` and `qt6-declarative` (already installed on Omarchy)

### One-Line Install (Quickest)

```bash
# Install launcher & "Omarchy Platformer" app entry:
curl -fsSL https://raw.githubusercontent.com/cgranier/omarchy-platformer-screensaver/main/install.sh | bash

# Install AND wire up as your default Omarchy screensaver:
curl -fsSL https://raw.githubusercontent.com/cgranier/omarchy-platformer-screensaver/main/install.sh | bash -s -- --set-default
```

### From Git Clone

```bash
git clone https://github.com/cgranier/omarchy-platformer-screensaver.git
cd omarchy-platformer-screensaver
./install.sh --set-default
```

To uninstall (and automatically restore Omarchy's built-in screensaver):

```bash
./uninstall.sh
```

### Game Vibes Only (Directly from Omarchy)

```bash
omarchy games vibes install https://github.com/cgranier/omarchy-platformer-screensaver
```

Or launch it anytime from **Game Vibes** in the app launcher (`Super + Space`), with built-in 8-bit Web Audio chiptune SFX!

### Arch Linux Package (`PKGBUILD`)
A distribution-ready `PKGBUILD` is included in [`packaging/PKGBUILD`](packaging/PKGBUILD).

---

## Usage

```bash
# Fullscreen screensaver across all monitors (cycles all 7 stages + random)
omarchy-platformer-screensaver force

# Fullscreen playable arcade mode
omarchy-platformer-screensaver --play

# Jump straight to a specific stage (1-7)
omarchy-platformer-screensaver --play --stage 5   # Underwater Reef
omarchy-platformer-screensaver --play --stage 6   # Zero-G Orbit
omarchy-platformer-screensaver --play --stage 4   # Chrono-Beetle Boss

# Procedural endless random stages (or deterministic seed)
omarchy-platformer-screensaver --play --random
omarchy-platformer-screensaver --windowed --seed 4242

# Preview in a 1280x720 window with any installed Omarchy theme
omarchy-platformer-screensaver --windowed --theme catppuccin-latte

# Live theme-morphing showcase mode (cycles themes every 2.8s!)
omarchy-platformer-screensaver --windowed --demo-themes
```

*(You can also run `./launch.sh` directly from the repository checkout.)*

### Play Mode Controls

| Key | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move left / right |
| `Space` / `W` / `↑` | Jump (tap for short hop; press again in mid-air to **Double Jump**; tap repeatedly underwater to **Swim**) |
| `Shift` / `K` / `X` | **Turbo Dash** (smashes bugs, slimes & jellyfish!) |
| `1` – `7` | Jump directly to Stage 1–7 |
| `G` | Generate a fresh **Procedural Random Stage** |
| `N` | Next stage |
| `R` | Restart current stage |
| `Tab` | Toggle between **Player Mode** and **Auto-AI** |
| `Esc` / `Q` | Quit |

---

## License

MIT — see [LICENSE](LICENSE).
