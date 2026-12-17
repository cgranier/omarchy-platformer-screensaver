#!/usr/bin/env bash
set -euo pipefail

# Resolve real directory even when invoked via symlink (e.g. ~/.local/bin/omarchy-launch-screensaver)
SOURCE="${BASH_SOURCE[0]}"
while [[ -L "$SOURCE" ]]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
SCRIPT_DIR="$(cd -P "$(dirname "$SOURCE")" && pwd)"

# Support system-installed copy (/usr/share/omarchy-platformer-screensaver) or repo checkout
if [[ -f "$SCRIPT_DIR/shell.qml" ]]; then
  APP_DIR="$SCRIPT_DIR"
elif [[ -f "/usr/share/omarchy-platformer-screensaver/shell.qml" ]]; then
  APP_DIR="/usr/share/omarchy-platformer-screensaver"
elif [[ -f "$HOME/.local/share/omarchy-platformer-screensaver/shell.qml" ]]; then
  APP_DIR="$HOME/.local/share/omarchy-platformer-screensaver"
else
  echo "omarchy-platformer-screensaver: could not locate shell.qml" >&2
  exit 1
fi

force=false
windowed=false
play_mode=false
random_mode=false
demo_themes=false
layershell_mode=false
debug_keys=false
theme_name=""
stage_num=""
seed_num=""

usage() {
  cat <<'EOF'
Usage: omarchy-platformer-screensaver [force] [options]

Launch the Omarchy Platformer Screensaver.

Options:
  force, --force        Launch even if Omarchy's screensaver toggle is off
  --windowed            Run in a 1280x720 preview window (via qml6) instead of fullscreen overlay
  --play                Playable arcade mode (A/D or Arrows, Space=Jump/Swim, Shift=Dash, 1-7=Stage, G=Random, R=Reset, Tab=AI, Esc=Quit)
  --stage <1-7>         Start on a specific stage:
                          1=Skyline, 2=Citadel, 3=Hyper-Compile, 4=Beat the Clock (Boss),
                          5=Deep Kernel (Underwater), 6=Zero-G Orbit (Space), 7=Root Cavern
  --random              Start in procedural endless random stage mode
  --seed <N>            Generate a deterministic procedural stage for seed N
  --demo-themes         Cycle live through Omarchy themes every 2.8s (great for demos!)
  --layershell          Use Quickshell wlr-layer-shell overlay across all monitors (non-interactive)
  --theme <name|path>   Test with a specific Omarchy theme (e.g. catppuccin-latte, gruvbox)
  -h, --help            Show this help
EOF
}

while (($# > 0)); do
  case "$1" in
    force|--force)
      force=true
      ;;
    --windowed)
      windowed=true
      ;;
    --play)
      play_mode=true
      ;;
    --random)
      random_mode=true
      ;;
    --demo-themes)
      demo_themes=true
      ;;
    --layershell)
      layershell_mode=true
      ;;
    --debug-keys)
      debug_keys=true
      ;;
    --stage)
      shift
      [[ -n "${1:-}" ]] || { echo "Missing value for --stage (1-7)" >&2; exit 1; }
      stage_num="$1"
      ;;
    --seed)
      shift
      [[ -n "${1:-}" ]] || { echo "Missing value for --seed" >&2; exit 1; }
      seed_num="$1"
      random_mode=true
      ;;
    --theme)
      shift
      [[ -n "${1:-}" ]] || { echo "Missing value for --theme" >&2; exit 1; }
      theme_name="$1"
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      # Ignore unknown extra args that omarchy-launch-screensaver callers might pass (like --effect)
      ;;
  esac
  shift
done

# Respect Omarchy's screensaver toggle in normal screensaver mode
if [[ "$force" == "false" && "$windowed" == "false" && "$play_mode" == "false" ]]; then
  if command -v omarchy-toggle-enabled >/dev/null 2>&1 && omarchy-toggle-enabled screensaver-off; then
    exit 0
  fi
fi

# Resolve theme colors.toml path
theme_file="$HOME/.local/state/omarchy/current/theme/colors.toml"
if [[ -n "$theme_name" ]]; then
  if [[ -f "$theme_name" ]]; then
    theme_file="$theme_name"
  elif [[ -f "$HOME/.config/omarchy/themes/$theme_name/colors.toml" ]]; then
    theme_file="$HOME/.config/omarchy/themes/$theme_name/colors.toml"
  elif [[ -f "/usr/share/omarchy/themes/$theme_name/colors.toml" ]]; then
    theme_file="/usr/share/omarchy/themes/$theme_name/colors.toml"
  else
    echo "Theme not found: $theme_name" >&2
    exit 1
  fi
fi

scores_file="$HOME/.local/state/omarchy-platformer-screensaver/scores.json"
theme_name_file="$HOME/.local/state/omarchy/current/theme.name"

if [[ "$layershell_mode" == "true" ]]; then
  export OMARCHY_SCREENSAVER_THEME_FILE="$theme_file"
  if [[ "$random_mode" == "true" ]]; then
    export OMARCHY_SCREENSAVER_RANDOM="1"
  fi
  if [[ -n "$seed_num" ]]; then
    export OMARCHY_SCREENSAVER_SEED="$seed_num"
  fi
  if [[ -n "$stage_num" ]]; then
    export OMARCHY_SCREENSAVER_STAGE="$stage_num"
  fi
  exec quickshell -n -p "$APP_DIR/shell.qml"
else
  # Default: native fullscreen QtQuick Wayland window so Hyprland delivers
  # rock-solid keyboard focus for Space/Enter Drop-In Player 1 takeover and
  # instant Esc/mouse dismissal. Disable IME so fcitx5 never swallows WASD keys.
  unset QT_IM_MODULE QT_IM_MODULES INPUT_METHOD XMODIFIERS
  export QML_XHR_ALLOW_FILE_READ=1
  export QML_DISABLE_DISK_CACHE=1
  qml_args=("$APP_DIR/WindowPreview.qml" "--" "--theme-file" "$theme_file" "--theme-name-file" "$theme_name_file" "--scores-file" "$scores_file")
  if [[ "$play_mode" == "true" ]]; then
    qml_args+=("--play")
  elif [[ "$windowed" == "false" && "$demo_themes" == "false" ]]; then
    qml_args+=("--screensaver")
  fi
  if [[ "$demo_themes" == "true" ]]; then
    qml_args+=("--demo-themes")
  fi
  if [[ "$windowed" == "false" ]]; then
    qml_args+=("--fullscreen")
  fi
  if [[ "$random_mode" == "true" ]]; then
    qml_args+=("--random")
  fi
  if [[ -n "$seed_num" ]]; then
    qml_args+=("--seed" "$seed_num")
  fi
  if [[ -n "$stage_num" ]]; then
    qml_args+=("--stage" "$stage_num")
  fi
  if [[ "$debug_keys" == "true" ]]; then
    qml_args+=("--debug-keys")
  fi
  exec qml6 "${qml_args[@]}"
fi
