#!/usr/bin/env python3
"""
Bundles engine/sprites.js, engine/level.js, and engine/game.js into a single,
offline-ready Omarchy Game Vibes HTML file (index.html) with:
  - Live Omarchy theme adaptation via #palette=<json>
  - Web Audio synthesized 8-bit chiptune SFX (toggleable with M)
  - Game Vibes title screen, pause menu (Esc), and Q -> history.back() return
  - Persistent localStorage speedrun best times
"""

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENGINE = ROOT / "engine"


def strip_qml_directives(src: str) -> str:
    lines = []
    for line in src.splitlines():
        if re.match(r"^\s*\.pragma\s+", line):
            continue
        if re.match(r"^\s*\.import\s+", line):
            continue
        lines.append(line)
    return "\n".join(lines)


def build_module_iife(var_name: str, src: str, exports: list[str], deps: str = "") -> str:
    body = strip_qml_directives(src)
    exp_pairs = ", ".join(f"{name}: {name}" for name in exports)
    return f"const {var_name} = (function({deps}) {{\n{body}\nreturn {{ {exp_pairs} }};\n}})({deps});"


def main() -> None:
    sprites_src = (ENGINE / "sprites.js").read_text(encoding="utf-8")
    level_src = (ENGINE / "level.js").read_text(encoding="utf-8")
    game_src = (ENGINE / "game.js").read_text(encoding="utf-8")

    sprites_exports = [
        "HERO_RUN_1", "HERO_RUN_2", "HERO_RUN_3", "HERO_JUMP", "HERO_FALL", "HERO_DASH",
        "BUG_WALK_1", "BUG_WALK_2", "GLITCH_BUG_1", "GLITCH_BUG_2",
        "CLOCK_1", "CLOCK_2", "SLIME_1", "SLIME_2", "SAW_1", "SAW_2",
        "SWOOPER_1", "SWOOPER_2", "BOSS_1", "BOSS_2",
        "JELLY_1", "JELLY_2", "ANCHOR_CLOCK", "METEOR_1", "METEOR_2",
        "SAT_1", "SAT_2", "CRYSTAL_1",
        "PKG_GEM_1", "PKG_GEM_2", "SPRING_IDLE", "SPRING_BOUNCE",
        "BOOST_PAD_1", "BOOST_PAD_2", "OMARCHY_EMBLEM", "drawSprite",
    ]
    level_exports = [
        "GROUND_Y", "WORLD_HEIGHT", "STAGE_COUNT", "buildStage", "buildRandomStage",
    ]
    game_exports = [
        "createGame", "loadSavedScores", "setThemeName", "stepGame", "renderGame",
        "setInput", "jumpToStage", "generateRandomStage", "restartStage",
        "toggleManualMode", "triggerDropIn", "formatClock",
    ]

    bundle = "\n\n".join([
        build_module_iife("Sprites", sprites_src, sprites_exports),
        build_module_iife("Level", level_src, level_exports),
        build_module_iife("Game", game_src, game_exports, "Sprites, Level"),
    ])

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Omarchy Platformer</title>
  <meta name="description" content="Speedrun the Omarchy logo across 7 biomes, squash bugs, and beat the clock">
  <style>
    :root {{
      --background: #1a1b26;
      --darker_background: #0e0e14;
      --lighter_background: #24283b;
      --foreground: #a9b1d6;
      --bright_foreground: #c0caf5;
      --accent: #7aa2f7;
      --muted: #414868;
      --green: #9ece6a;
      --red: #f7768e;
      --yellow: #e0af68;
      --cyan: #449dab;
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; user-select: none; }}
    html, body {{
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--darker_background);
      color: var(--foreground);
      font-family: ui-monospace, "JetBrains Mono", "Fira Code", monospace;
    }}
    canvas {{
      display: block;
      width: 100vw;
      height: 100vh;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }}
    .overlay {{
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: color-mix(in srgb, var(--darker_background) 62%, transparent);
      backdrop-filter: blur(2px);
      z-index: 10;
    }}
    .overlay.hidden {{ display: none; }}
    .card {{
      width: min(600px, 92vw);
      background: color-mix(in srgb, var(--darker_background) 94%, transparent);
      border: 2px solid var(--accent);
      padding: 24px 28px;
      text-align: center;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
    }}
    .badge {{
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.16em;
      color: var(--green);
      margin-bottom: 8px;
      text-transform: uppercase;
    }}
    h1 {{
      font-size: clamp(22px, 4vw, 30px);
      letter-spacing: 0.08em;
      color: var(--bright_foreground);
      margin-bottom: 8px;
    }}
    .tagline {{
      font-size: 13px;
      color: var(--foreground);
      margin-bottom: 18px;
      line-height: 1.45;
    }}
    .stages {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
      margin-bottom: 18px;
    }}
    .stage-btn {{
      background: var(--lighter_background);
      color: var(--foreground);
      border: 1px solid var(--muted);
      padding: 5px 9px;
      font-family: inherit;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }}
    .stage-btn:hover, .stage-btn.active {{
      border-color: var(--accent);
      color: var(--bright_foreground);
      background: color-mix(in srgb, var(--accent) 22%, var(--lighter_background));
    }}
    .primary-btn {{
      display: inline-block;
      background: var(--accent);
      color: var(--darker_background);
      border: none;
      padding: 10px 26px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.08em;
      cursor: pointer;
      margin-bottom: 14px;
    }}
    .primary-btn:hover {{ filter: brightness(1.1); }}
    .controls {{
      font-size: 11px;
      color: var(--foreground);
      line-height: 1.7;
      margin-top: 4px;
    }}
    .key {{
      display: inline-block;
      padding: 1px 6px;
      border: 1px solid var(--muted);
      background: var(--lighter_background);
      color: var(--bright_foreground);
      font-weight: 700;
      font-size: 10px;
      margin: 0 2px;
    }}
    .leave {{
      margin-top: 12px;
      font-size: 11px;
      color: var(--muted);
    }}
    .pause-actions {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
      margin: 16px 0 10px;
    }}
    .sec-btn {{
      background: var(--lighter_background);
      color: var(--bright_foreground);
      border: 1px solid var(--muted);
      padding: 8px 14px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }}
    .sec-btn:hover {{ border-color: var(--accent); }}
    .sec-btn.danger:hover {{ border-color: var(--red); color: var(--red); }}
  </style>
</head>
<body>
  <canvas id="game"></canvas>

  <div id="titleOverlay" class="overlay">
    <div class="card">
      <div class="badge">OMARCHY GAME VIBES • 7 BIOMES + PROCEDURAL</div>
      <h1>OMARCHY PLATFORMER</h1>
      <p class="tagline">
        Race across the Omarchy logo &amp; wordmark, squash Linux bugs, defeat the Chrono-Beetle boss, and beat the install clock.
      </p>
      <div class="stages" id="stagePicker"></div>
      <button id="playBtn" class="primary-btn">PRESS SPACE TO PLAY</button>
      <div class="controls">
        <span class="key">A/D</span> or <span class="key">←/→</span> Move &nbsp;
        <span class="key">SPACE</span> Jump / 2x Jump / Swim &nbsp;
        <span class="key">SHIFT</span> Dash<br>
        <span class="key">1-7</span>&nbsp;Stage &nbsp;
        <span class="key">G</span>&nbsp;Random &nbsp;
        <span class="key">R</span>&nbsp;Reset &nbsp;
        <span class="key">M</span>&nbsp;Sound &nbsp;
        <span class="key">TAB</span>&nbsp;Auto-AI &nbsp;
        <span class="key">ESC</span>&nbsp;Pause
      </div>
      <p class="leave">Press <span class="key">ESC</span> to return to Game Vibes</p>
    </div>
  </div>

  <div id="pauseOverlay" class="overlay hidden">
    <div class="card">
      <div class="badge" id="pauseStageLabel">PAUSED</div>
      <h1>PAUSED</h1>
      <div class="pause-actions">
        <button id="resumeBtn" class="primary-btn" style="margin:0;">RESUME (ESC)</button>
        <button id="restartBtn" class="sec-btn">RESTART (R)</button>
        <button id="randomBtn" class="sec-btn">RANDOM STAGE (G)</button>
        <button id="soundBtn" class="sec-btn">SOUND: ON (M)</button>
        <button id="aiBtn" class="sec-btn">TOGGLE AUTO-AI (TAB)</button>
        <button id="leaveBtn" class="sec-btn danger">BACK TO GAME VIBES (Q)</button>
      </div>
      <p class="leave">Press <span class="key">Q</span> to go back to Game Vibes</p>
    </div>
  </div>

  <script>
  (function() {{
    "use strict";

    // =========================================================================
    // ENGINE BUNDLE (sprites.js + level.js + game.js)
    // =========================================================================
{bundle}

    // =========================================================================
    // GAME VIBES THEME & SAVED SCORES INTEGRATION
    // =========================================================================
    const NAME = "omarchy-platformer";

    function launchParam(name) {{
      return new URLSearchParams(location.hash.slice(1)).get(name);
    }}

    function hexLuminance(hex) {{
      const s = String(hex || "").replace("#", "");
      if (s.length !== 6) return 0.1;
      return 0.2126 * (parseInt(s.slice(0, 2), 16) / 255)
           + 0.7152 * (parseInt(s.slice(2, 4), 16) / 255)
           + 0.0722 * (parseInt(s.slice(4, 6), 16) / 255);
    }}

    function mixHex(hexA, hexB, t) {{
      const a = String(hexA || "#000000").replace("#", "");
      const b = String(hexB || "#ffffff").replace("#", "");
      if (a.length !== 6 || b.length !== 6) return hexA;
      const r = Math.round(parseInt(a.slice(0, 2), 16) * (1 - t) + parseInt(b.slice(0, 2), 16) * t);
      const g = Math.round(parseInt(a.slice(2, 4), 16) * (1 - t) + parseInt(b.slice(2, 4), 16) * t);
      const bl = Math.round(parseInt(a.slice(4, 6), 16) * (1 - t) + parseInt(b.slice(4, 6), 16) * t);
      const p2 = n => (n < 16 ? "0" : "") + Math.max(0, Math.min(255, n)).toString(16);
      return "#" + p2(r) + p2(g) + p2(bl);
    }}

    function validHex(v) {{
      return typeof v === "string" && /^#[0-9a-f]{{6}}$/i.test(v) ? v : "";
    }}

    function buildPaletteFromHash() {{
      let raw = {{}};
      try {{ raw = JSON.parse(launchParam("palette") || "{{}}"); }} catch {{ raw = {{}}; }}

      const bg = validHex(raw.background) || validHex(raw.color0) || "#1a1b26";
      const fg = validHex(raw.foreground) || validHex(raw.color7) || "#a9b1d6";
      const modeVal = (raw.mode === "light" || raw.mode === "dark")
        ? raw.mode
        : ((raw.theme_type === "light" || raw.theme_type === "dark") ? raw.theme_type : (hexLuminance(bg) > 0.55 ? "light" : "dark"));
      const isLight = modeVal === "light";

      const red = validHex(raw.red) || validHex(raw.color1) || "#f7768e";
      const yellow = validHex(raw.yellow) || validHex(raw.color3) || "#e0af68";
      const green = validHex(raw.green) || validHex(raw.color2) || "#9ece6a";
      const cyan = validHex(raw.cyan) || validHex(raw.color6) || "#449dab";
      const accent = validHex(raw.accent) || validHex(raw.blue) || validHex(raw.color4) || "#7aa2f7";
      const magenta = validHex(raw.magenta) || validHex(raw.purple) || validHex(raw.color5) || "#ad8ee6";

      const pal = {{
        isLight,
        bg,
        darkBg: validHex(raw.dark_background) || validHex(raw.dark_bg) || mixHex(bg, "#000000", isLight ? 0.04 : 0.22),
        darkerBg: validHex(raw.darker_background) || validHex(raw.darker_bg) || mixHex(bg, "#000000", isLight ? 0.08 : 0.40),
        lightBg: validHex(raw.lighter_background) || mixHex(bg, fg, isLight ? 0.08 : 0.12),
        selection: validHex(raw.selection) || validHex(raw.selection_background) || mixHex(bg, fg, 0.14),
        muted: validHex(raw.muted) || validHex(raw.color8) || mixHex(bg, fg, 0.35),
        fg,
        darkFg: validHex(raw.dark_foreground) || mixHex(fg, bg, 0.40),
        brightFg: validHex(raw.bright_foreground) || validHex(raw.color15) || mixHex(fg, isLight ? "#000000" : "#ffffff", 0.25),
        accent,
        red,
        brightRed: validHex(raw.bright_red) || validHex(raw.color9) || red,
        yellow,
        brightYellow: validHex(raw.bright_yellow) || validHex(raw.color11) || yellow,
        orange: validHex(raw.orange) || mixHex(red, yellow, 0.5),
        green,
        brightGreen: validHex(raw.bright_green) || validHex(raw.color10) || green,
        cyan,
        brightCyan: validHex(raw.bright_cyan) || validHex(raw.color14) || cyan,
        blue: validHex(raw.blue) || validHex(raw.color4) || accent,
        magenta,
        brightMagenta: validHex(raw.bright_magenta) || validHex(raw.color13) || magenta,
      }};

      const rootStyle = document.documentElement.style;
      rootStyle.setProperty("--background", pal.bg);
      rootStyle.setProperty("--darker_background", pal.darkerBg);
      rootStyle.setProperty("--lighter_background", pal.lightBg);
      rootStyle.setProperty("--foreground", pal.fg);
      rootStyle.setProperty("--bright_foreground", pal.brightFg);
      rootStyle.setProperty("--accent", pal.accent);
      rootStyle.setProperty("--muted", pal.muted);
      rootStyle.setProperty("--green", pal.green);
      rootStyle.setProperty("--red", pal.red);
      rootStyle.setProperty("--yellow", pal.yellow);
      rootStyle.setProperty("--cyan", pal.cyan);
      return pal;
    }}

    const saved = {{
      get(key, fallback) {{
        try {{ const v = JSON.parse(localStorage.getItem(`omarchy-game:${{NAME}}:${{key}}`)); return v ?? fallback; }}
        catch {{ return fallback; }}
      }},
      set(key, value) {{
        try {{ localStorage.setItem(`omarchy-game:${{NAME}}:${{key}}`, JSON.stringify(value)); }} catch {{}}
      }},
    }};

    // =========================================================================
    // SYNTHESIZED 8-BIT WEB AUDIO CHIPTUNE SFX (zero external assets!)
    // =========================================================================
    let audioCtx = null;
    let soundEnabled = saved.get("sound", true);

    function ensureAudio() {{
      if (!soundEnabled) return null;
      if (!audioCtx) {{
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }}
      if (audioCtx && audioCtx.state === "suspended") {{
        audioCtx.resume().catch(() => {{}});
      }}
      return audioCtx;
    }}

    function beep(freqStart, freqEnd, dur, type, vol, delay) {{
      const ctx = ensureAudio();
      if (!ctx) return;
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {{
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
      }}
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    }}

    function playSfx(evt) {{
      if (!soundEnabled || uiMode !== "playing") return;
      switch (evt.name) {{
        case "jump":       beep(240, 520, 0.09, "square", 0.07); break;
        case "doublejump": beep(420, 780, 0.10, "square", 0.07); break;
        case "swim":       beep(210, 340, 0.08, "triangle", 0.07); break;
        case "dash":       beep(520, 140, 0.11, "sawtooth", 0.06); break;
        case "spring":     beep(220, 880, 0.16, "square", 0.08); break;
        case "pkg": {{
          const pitch = 660 + ((evt.extra || 0) % 6) * 55;
          beep(pitch, pitch * 1.35, 0.07, "square", 0.06);
          break;
        }}
        case "stomp": {{
          const mult = Math.pow(1.12, Math.min(6, evt.extra || 1));
          beep(300 * mult, 140, 0.07, "square", 0.08);
          beep(440 * mult, 680 * mult, 0.08, "square", 0.06, 0.04);
          break;
        }}
        case "clock":
          beep(1040, 1040, 0.06, "triangle", 0.08);
          beep(1320, 1320, 0.08, "triangle", 0.07, 0.05);
          break;
        case "bosshit":
          beep(150, 55, 0.16, "sawtooth", 0.10);
          beep(640, 960, 0.11, "square", 0.08, 0.05);
          break;
        case "bossko":
          beep(180, 40, 0.35, "sawtooth", 0.11);
          beep(523, 523, 0.09, "square", 0.08, 0.10);
          beep(659, 659, 0.09, "square", 0.08, 0.19);
          beep(784, 784, 0.09, "square", 0.08, 0.28);
          beep(1046, 1046, 0.22, "square", 0.09, 0.37);
          break;
        case "dropin":
          beep(523, 523, 0.07, "square", 0.07, 0.00);
          beep(659, 659, 0.07, "square", 0.07, 0.07);
          beep(784, 784, 0.11, "square", 0.08, 0.14);
          break;
        case "victory":
          beep(523, 523, 0.08, "square", 0.08, 0.00);
          beep(659, 659, 0.08, "square", 0.08, 0.08);
          beep(784, 784, 0.08, "square", 0.08, 0.16);
          beep(1046, 1046, 0.22, "square", 0.09, 0.24);
          break;
        case "hurt":
          beep(220, 85, 0.14, "sawtooth", 0.08);
          break;
      }}
    }}

    // =========================================================================
    // APP STATE & GAME VIBES LOOP
    // =========================================================================
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    const titleOverlay = document.getElementById("titleOverlay");
    const pauseOverlay = document.getElementById("pauseOverlay");
    const pauseStageLabel = document.getElementById("pauseStageLabel");
    const stagePicker = document.getElementById("stagePicker");
    const soundBtn = document.getElementById("soundBtn");

    let pal = buildPaletteFromHash();
    window.addEventListener("hashchange", () => {{ pal = buildPaletteFromHash(); }});

    const seedParam = launchParam("seed");
    const initialSeed = seedParam !== null ? (Number(seedParam) || 42) : 0;
    const gameState = Game.createGame(false, initialSeed ? -1 : 0, initialSeed > 0, initialSeed);
    gameState.showAttractHint = false;
    Game.loadSavedScores(gameState, saved.get("scores", {{}}));

    let uiMode = "title"; // "title" | "playing" | "paused"
    let selectedStage = initialSeed ? -1 : 0;

    const STAGE_LABELS = [
      {{ idx: 0, label: "1-1 SKYLINE" }},
      {{ idx: 1, label: "1-2 CITADEL" }},
      {{ idx: 2, label: "1-3 SKY-ISLANDS" }},
      {{ idx: 3, label: "1-4 BOSS" }},
      {{ idx: 4, label: "1-5 UNDERWATER" }},
      {{ idx: 5, label: "1-6 SPACE" }},
      {{ idx: 6, label: "1-7 CAVERNS" }},
      {{ idx: -1, label: "RANDOM" }},
    ];

    function renderStageButtons() {{
      stagePicker.innerHTML = "";
      for (const s of STAGE_LABELS) {{
        const btn = document.createElement("button");
        btn.className = "stage-btn" + (selectedStage === s.idx ? " active" : "");
        btn.textContent = s.label;
        btn.onclick = () => {{
          selectedStage = s.idx;
          renderStageButtons();
          if (s.idx < 0) Game.generateRandomStage(gameState, initialSeed || 0);
          else Game.jumpToStage(gameState, s.idx);
        }};
        stagePicker.appendChild(btn);
      }}
    }}
    renderStageButtons();

    function updateSoundLabel() {{
      soundBtn.textContent = "SOUND: " + (soundEnabled ? "ON (M)" : "OFF (M)");
    }}
    updateSoundLabel();

    function leaveToGameVibes() {{
      if (history.length > 1) history.back();
      else window.close();
    }}

    function startPlaying() {{
      ensureAudio();
      uiMode = "playing";
      titleOverlay.classList.add("hidden");
      pauseOverlay.classList.add("hidden");
      gameState.showAttractHint = true;
      if (selectedStage < 0) Game.generateRandomStage(gameState, initialSeed || 0);
      else Game.jumpToStage(gameState, selectedStage);
      Game.triggerDropIn(gameState);
    }}

    function setPaused(paused) {{
      if (uiMode === "title") return;
      uiMode = paused ? "paused" : "playing";
      pauseOverlay.classList.toggle("hidden", !paused);
      if (paused) {{
        pauseStageLabel.textContent = gameState.level.code + "  " + gameState.level.name;
        Game.setInput(gameState, "left", false);
        Game.setInput(gameState, "right", false);
        Game.setInput(gameState, "jump", false);
      }}
    }}

    document.getElementById("playBtn").onclick = startPlaying;
    document.getElementById("resumeBtn").onclick = () => setPaused(false);
    document.getElementById("restartBtn").onclick = () => {{ Game.restartStage(gameState); setPaused(false); }};
    document.getElementById("randomBtn").onclick = () => {{ Game.generateRandomStage(gameState, 0); setPaused(false); }};
    soundBtn.onclick = () => {{
      soundEnabled = !soundEnabled;
      saved.set("sound", soundEnabled);
      updateSoundLabel();
    }};
    document.getElementById("aiBtn").onclick = () => {{ Game.toggleManualMode(gameState); setPaused(false); }};
    document.getElementById("leaveBtn").onclick = leaveToGameVibes;

    // Keyboard controls adhering strictly to the Game Vibes Esc/P/Q contract
    window.addEventListener("keydown", (e) => {{
      const code = e.code;

      if (uiMode === "title") {{
        if (code === "Escape" || code === "KeyQ") {{
          e.preventDefault();
          leaveToGameVibes();
        }} else if (code === "Space" || code === "Enter") {{
          e.preventDefault();
          startPlaying();
        }} else if (code >= "Digit1" && code <= "Digit7") {{
          e.preventDefault();
          selectedStage = Number(code.slice(5)) - 1;
          renderStageButtons();
          Game.jumpToStage(gameState, selectedStage);
        }} else if (code === "KeyG") {{
          e.preventDefault();
          selectedStage = -1;
          renderStageButtons();
          Game.generateRandomStage(gameState, 0);
        }}
        return;
      }}

      if (uiMode === "paused") {{
        if (code === "Escape" || code === "KeyP" || code === "Space") {{
          e.preventDefault();
          setPaused(false);
        }} else if (code === "KeyQ") {{
          e.preventDefault();
          leaveToGameVibes();
        }} else if (code === "KeyR") {{
          e.preventDefault();
          Game.restartStage(gameState);
          setPaused(false);
        }} else if (code === "KeyG") {{
          e.preventDefault();
          Game.generateRandomStage(gameState, 0);
          setPaused(false);
        }} else if (code === "KeyM") {{
          e.preventDefault();
          soundEnabled = !soundEnabled;
          saved.set("sound", soundEnabled);
          updateSoundLabel();
        }} else if (code === "Tab") {{
          e.preventDefault();
          Game.toggleManualMode(gameState);
          setPaused(false);
        }}
        return;
      }}

      // Playing mode
      if (code === "Escape" || code === "KeyP") {{
        e.preventDefault();
        setPaused(true);
        return;
      }}
      if (code === "KeyM") {{
        e.preventDefault();
        soundEnabled = !soundEnabled;
        saved.set("sound", soundEnabled);
        updateSoundLabel();
        return;
      }}
      if (code === "Tab") {{
        e.preventDefault();
        Game.toggleManualMode(gameState);
        return;
      }}
      if (code === "KeyR") {{
        e.preventDefault();
        Game.restartStage(gameState);
        return;
      }}
      if (code === "KeyN") {{
        e.preventDefault();
        if (gameState.stageIndex < 0) Game.generateRandomStage(gameState, 0);
        else Game.jumpToStage(gameState, gameState.stageIndex + 1);
        return;
      }}
      if (code === "KeyG") {{
        e.preventDefault();
        Game.generateRandomStage(gameState, 0);
        return;
      }}
      if (code >= "Digit1" && code <= "Digit7") {{
        e.preventDefault();
        Game.jumpToStage(gameState, Number(code.slice(5)) - 1);
        return;
      }}

      // Drop-in takeover if currently in Auto-AI mode
      if (!gameState.manualMode && (code === "Space" || code === "Enter" || code === "ArrowLeft" || code === "ArrowRight" || code === "KeyA" || code === "KeyD" || code === "KeyW" || code === "ArrowUp")) {{
        Game.triggerDropIn(gameState);
      }}

      if (code === "ArrowLeft" || code === "KeyA") {{ e.preventDefault(); Game.setInput(gameState, "left", true); }}
      if (code === "ArrowRight" || code === "KeyD") {{ e.preventDefault(); Game.setInput(gameState, "right", true); }}
      if (code === "Space" || code === "ArrowUp" || code === "KeyW") {{
        e.preventDefault();
        if (!e.repeat) Game.setInput(gameState, "jump", true);
      }}
      if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyK" || code === "KeyX") {{
        e.preventDefault();
        if (!e.repeat) Game.setInput(gameState, "dash", true);
      }}
    }});

    window.addEventListener("keyup", (e) => {{
      const code = e.code;
      if (code === "ArrowLeft" || code === "KeyA") Game.setInput(gameState, "left", false);
      if (code === "ArrowRight" || code === "KeyD") Game.setInput(gameState, "right", false);
      if (code === "Space" || code === "ArrowUp" || code === "KeyW") Game.setInput(gameState, "jump", false);
    }});

    function resize() {{
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    }}
    window.addEventListener("resize", resize);
    resize();

    let lastTs = performance.now();
    function frame(ts) {{
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (uiMode !== "paused") {{
        Game.stepGame(gameState, dt);
        if (gameState.sfxQueue && gameState.sfxQueue.length > 0) {{
          while (gameState.sfxQueue.length > 0) {{
            playSfx(gameState.sfxQueue.shift());
          }}
        }}
        if (gameState.newRecordEvent) {{
          gameState.newRecordEvent = null;
          saved.set("scores", gameState.bestTimes);
        }}
      }}

      Game.renderGame(ctx, canvas.width, canvas.height, gameState, pal);
      requestAnimationFrame(frame);
    }}
    requestAnimationFrame(frame);
  }})();
  </script>
</body>
</html>
"""

    out_path = ROOT / "index.html"
    out_path.write_text(html, encoding="utf-8")
    print(f"Built {out_path} ({len(html):,} bytes)")


if __name__ == "__main__":
    main()
