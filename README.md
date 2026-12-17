# Omarchy Platformer Screensaver

A native Wayland layer-shell screensaver **and playable retro arcade platformer** for Omarchy, built with Quickshell and QtQuick Canvas.

## 4 Stages
1. **1-1 OMARCHY SKYLINE** — Start at the O-Maze shrine and race across the chunky `omarchy` wordmark rooftops.
2. **1-2 O-MAZE CITADEL** — Giant architectural Omarchy O-Maze towers linked by moving platforms, Memory-Leak Slimes, and rotating Clock-Hand Pendulums.
3. **1-3 HYPER-COMPILE RUSH** — High-altitude floating `omarchy` sky-islands with Turbo Boost chevron pads, Kernel-Panic Sawblades, and dive-bombing Stopwatch Swoopers.
4. **1-4 BEAT THE CLOCK** — Clockwork speedrun gauntlet ending in the **CHRONO-BEETLE Boss Arena** (3 stomps unlock the golden Omarchy install flag!).

## Enemies & Hazards
- **Code Bugs** — patrolling beetles (stompable: `BUG FIXED!`)
- **Winged Glitch Bugs** — hovering over gaps (stompable: `PATCHED!`)
- **Memory-Leak Slimes** — hopping green/cyan ooze (stompable: `MEM FREED!`)
- **Bouncing Alarm Clocks** — stomp to spring high (`SNOOZED!`)
- **Clock-Hand Pendulums** — rotating time firebars
- **Kernel-Panic Sawblades** — racing along rails (jump over!)
- **Stopwatch Swoopers** — winged diving clocks (stompable: `TIMEOUT!`)
- **CHRONO-BEETLE (Stage 4 Boss)** — giant clockwork bug guarding the final flag
- **Giant Pursuing Clock ("TIME")** — relentlessly chases the install from the left

## Usage

```bash
# Fullscreen screensaver across all monitors (cycles Stages 1-4; any key or mouse move exits)
./launch.sh force

# Fullscreen playable arcade mode!
./launch.sh --play

# Windowed 1280x720 playable mode starting on Stage 4 (Boss!)
./launch.sh --windowed --play --stage 4

# Test with any Omarchy theme
./launch.sh --windowed --theme catppuccin-latte --stage 2
./launch.sh --windowed --theme gruvbox --stage 3
```

## Controls (`--play` mode)
- **`A` / `D` or `←` / `→`**: Move
- **`Space` / `W` / `↑`**: Jump (tap for short hop; press again in mid-air to **Double Jump**)
- **`Shift` / `K` / `X`**: **Turbo Dash** (smashes right through bugs & slimes!)
- **`1`–`4` / `N`**: Jump directly to Stage 1–4 / Next stage
- **`R`**: Quick restart current stage
- **`Tab`**: Toggle between Player Mode and Auto-AI Screensaver Mode
- **`Esc` / `Q`**: Quit
