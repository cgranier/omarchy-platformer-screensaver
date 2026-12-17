.pragma library

.import "sprites.js" as Sprites
.import "level.js" as Level

var GRAVITY = 820;
var RUN_SPEED = 132;
var DASH_SPEED = 212;
var JUMP_VEL = -305;
var DOUBLE_JUMP_VEL = -275;
var SPRING_VEL = -415;
var STOMP_VEL = -265;

function createGame(manualMode, initialStage) {
  var startStage = typeof initialStage === "number" && initialStage >= 0 ? initialStage : 0;
  var state = {
    manualMode: !!manualMode,
    stageIndex: startStage % Level.STAGE_COUNT,
    runIndex: 0,
    time: 0,
    runTime: 0,
    bestTimes: {},         // per-stage fastest times
    phase: "running",      // "running" | "victory" | "transition"
    phaseTimer: 0,
    nextStageIndex: 0,
    fadeAlpha: 0,
    shakeTime: 0,
    shakeMag: 0,
    bugsSquashed: 0,
    pkgsCollected: 0,
    totalPkgs: 0,
    comboCount: 0,
    litLetters: {},
    cameraX: 0,
    viewW: 520,
    viewH: 292,
    input: {
      left: false,
      right: false,
      jumpHeld: false,
      jumpBuffer: 0,
      jumpCut: false,
      dashPressed: false
    },
    level: null,
    hero: null,
    chaser: null,
    particles: [],
    popups: [],
    afterimages: [],
    stars: [],
    clouds: []
  };

  initBackdrop(state);
  loadStage(state, state.stageIndex, 0);
  return state;
}

function initBackdrop(state) {
  state.stars = [];
  for (var i = 0; i < 64; i++) {
    state.stars.push({
      x: (i * 97 + 23) % 900,
      y: 26 + ((i * 53 + 11) % 150),
      size: (i % 5 === 0) ? 2 : 1,
      phase: i * 0.7
    });
  }
  state.clouds = [];
  for (var c = 0; c < 10; c++) {
    state.clouds.push({
      x: c * 135 + 15,
      y: 36 + (c % 3) * 24,
      w: 44 + (c % 4) * 14,
      speed: 5 + (c % 3) * 3
    });
  }
}

function loadStage(state, stageIndex, runIndex) {
  state.stageIndex = ((stageIndex % Level.STAGE_COUNT) + Level.STAGE_COUNT) % Level.STAGE_COUNT;
  state.runIndex = runIndex;
  state.level = Level.buildStage(state.stageIndex, runIndex);
  state.runTime = 0;
  state.phase = "running";
  state.phaseTimer = 0;
  state.bugsSquashed = 0;
  state.pkgsCollected = 0;
  state.comboCount = 0;
  state.totalPkgs = state.level.gems.length;
  state.litLetters = {};
  state.particles = [];
  state.popups = [];
  state.afterimages = [];
  state.cameraX = 0;

  state.hero = {
    x: state.level.spawnX,
    y: state.level.spawnY,
    w: 22,
    h: 24,
    vx: state.manualMode ? 0 : RUN_SPEED,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTime: 0,
    airJumpsLeft: 1,
    jumpCooldown: 0,
    invulnTimer: 0.65,
    dashTimer: 0,
    dashCooldown: 0,
    animTimer: 0,
    stuckTimer: 0,
    lastX: state.level.spawnX,
    waypointIdx: 0
  };

  state.chaser = {
    x: -78,
    y: 168,
    radius: 44,
    speed: state.level.chaserSpeed + (runIndex % 3) * 3,
    angle: 0
  };

  spawnBurst(state, state.hero.x + 11, state.hero.y + 12, "accent", 14);
  spawnPopup(state, state.hero.x + 18, state.hero.y - 10, state.level.code + " " + state.level.name, "accent");
}

function jumpToStage(state, stageIndex) {
  state.fadeAlpha = 0;
  loadStage(state, stageIndex, state.runIndex);
}

function restartStage(state) {
  state.fadeAlpha = 0;
  loadStage(state, state.stageIndex, state.runIndex);
}

function toggleManualMode(state) {
  state.manualMode = !state.manualMode;
  state.input.left = false;
  state.input.right = false;
  state.input.jumpHeld = false;
  state.input.jumpBuffer = 0;
  state.input.dashPressed = false;
  spawnPopup(state, state.hero.x + 11, state.hero.y - 10, state.manualMode ? "PLAYER MODE!" : "AUTO-AI MODE", "cyan");
}

function setInput(state, name, active) {
  if (!state) return;
  if (name === "jump") {
    if (active && !state.input.jumpHeld) {
      state.input.jumpBuffer = 0.13;
    } else if (!active && state.input.jumpHeld) {
      state.input.jumpCut = true;
    }
    state.input.jumpHeld = active;
  } else if (name === "dash") {
    if (active) state.input.dashPressed = true;
  } else {
    state.input[name] = active;
  }
}

function spawnBurst(state, x, y, colorKey, count) {
  for (var i = 0; i < count; i++) {
    var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    var spd = 35 + Math.random() * 105;
    state.particles.push({
      x: x, y: y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 38,
      size: Math.random() < 0.45 ? 3 : 2,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8,
      colorKey: colorKey,
      gravity: 240
    });
  }
}

function spawnDust(state, x, y, count) {
  for (var i = 0; i < count; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y,
      vx: -20 - Math.random() * 35,
      vy: -12 - Math.random() * 24,
      size: 2,
      life: 0.22 + Math.random() * 0.18,
      maxLife: 0.4,
      colorKey: "muted",
      gravity: 30
    });
  }
}

function spawnPopup(state, x, y, text, colorKey) {
  state.popups.push({
    x: x, y: y,
    vy: -28,
    text: text,
    colorKey: colorKey,
    life: 1.0,
    maxLife: 1.0
  });
}

function triggerShake(state, mag, duration) {
  state.shakeMag = Math.max(state.shakeMag, mag);
  state.shakeTime = Math.max(state.shakeTime, duration);
}

// =============================================================================
// AUTONOMOUS SPEEDRUNNER + BOSS-FIGHTER AI
// =============================================================================
function computeAiControls(state, dt) {
  var h = state.hero;
  var lvl = state.level;
  var ctrl = { moveDir: 1, wantJump: false, wantDash: false };
  var heroFootY = h.y + h.h;
  var heroCenterX = h.x + h.w * 0.5;

  // --- BOSS ARENA AI (Stage 4: actively fights and defeats Chrono-Beetle!) ---
  if (lvl.hasBoss && lvl.boss && lvl.boss.alive && h.x >= lvl.boss.arenaStartX - 10) {
    var b = lvl.boss;
    var bossCx = b.x + b.w * 0.5;
    var dxBoss = bossCx - heroCenterX;

    if (b.hurtTimer > 0) {
      // Back off slightly while boss is flashing invulnerable
      ctrl.moveDir = dxBoss > 0 ? -1 : 1;
      if (h.x < b.minX + 30) ctrl.moveDir = 1;
      if (h.x > b.maxX - 45) ctrl.moveDir = -1;
      if (h.onGround && Math.abs(dxBoss) < 60) ctrl.wantJump = true;
    } else {
      // Move toward Chrono-Beetle and leap high to stomp its glowing top bell!
      ctrl.moveDir = dxBoss >= 0 ? 1 : -1;
      if (Math.abs(dxBoss) < 72 && h.onGround) {
        ctrl.wantJump = true;
      } else if (!h.onGround && h.vy > 30 && Math.abs(dxBoss) < 42 && h.y > b.y - 24 && h.airJumpsLeft > 0) {
        // Double-jump to clear the shell cleanly and land right on top!
        ctrl.wantJump = true;
      }
    }
    return ctrl;
  }

  // Advance waypoint index once passed
  while (h.waypointIdx < lvl.waypoints.length && h.x > lvl.waypoints[h.waypointIdx].x + 14) {
    h.waypointIdx++;
  }
  var wp = h.waypointIdx < lvl.waypoints.length ? lvl.waypoints[h.waypointIdx] : null;

  // 1. Speed-dash when the giant chasing clock looms close
  if (lvl.hasChaser && h.x - state.chaser.x < 165 && h.dashCooldown <= 0 && h.dashTimer <= 0) {
    ctrl.wantDash = true;
  }

  // 2. Evade clock-hand pendulums
  for (var pIdx = 0; pIdx < lvl.pendulums.length; pIdx++) {
    var pen = lvl.pendulums[pIdx];
    var pdx = pen.cx - heroCenterX;
    if (pdx > -10 && pdx < 56 && Math.abs(pen.cy - (h.y + 12)) < 48) {
      if (h.onGround || (h.vy > 20 && h.airJumpsLeft > 0)) {
        ctrl.wantJump = true;
      }
    }
  }

  // 3. React to enemies ahead (stomp bugs/slimes, vault clocks/sawblades/swoopers!)
  for (var i = 0; i < lvl.enemies.length; i++) {
    var e = lvl.enemies[i];
    if (!e.alive) continue;
    var dx = (e.x + e.w * 0.5) - heroCenterX;
    var dy = (e.y + e.h * 0.5) - (h.y + h.h * 0.5);

    if ((e.kind === "bug" || e.kind === "slime") && dx > 6 && dx < 56 && Math.abs(dy) < 26) {
      if (h.onGround && dx < 48) ctrl.wantJump = true;
    } else if (e.kind === "saw" && dx > 4 && dx < 68 && Math.abs(dy) < 34) {
      if (h.onGround) {
        ctrl.wantJump = true;
        if (dx < 46 && h.dashCooldown <= 0) ctrl.wantDash = true;
      } else if (h.vy > 10 && h.airJumpsLeft > 0 && Math.abs(dx) < 34) {
        ctrl.wantJump = true;
      }
    } else if (e.kind === "clock" && dx > 4 && dx < 62 && Math.abs(dy) < 32) {
      if (h.onGround) {
        ctrl.wantJump = true;
        if (dx < 40 && h.dashCooldown <= 0) ctrl.wantDash = true;
      }
    } else if ((e.kind === "glitch" || e.kind === "swooper") && dx > 6 && dx < 54 && Math.abs(dy) < 28) {
      if (h.onGround && e.y > h.y - 10) ctrl.wantJump = true;
    }
  }

  // 4. Waypoint jumps
  if (wp && h.onGround) {
    var distWp = wp.x - heroCenterX;
    if (wp.action === "jump" && distWp > -10 && distWp < 28) {
      ctrl.wantJump = true;
    }
  }

  // 5. Ledge-edge leap across gaps
  if (h.onGround && heroFootY < Level.GROUND_Y - 10) {
    var lookAheadX = heroCenterX + 14;
    var stillSupported = false;
    for (var p = 0; p < lvl.platforms.length; p++) {
      var pl = lvl.platforms[p];
      if (Math.abs(pl.y - heroFootY) <= 5 && lookAheadX >= pl.x && lookAheadX <= pl.x + pl.w) {
        stillSupported = true;
        break;
      }
    }
    if (!stillSupported) {
      for (var m = 0; m < lvl.movers.length; m++) {
        var mv = lvl.movers[m];
        if (Math.abs(mv.y - heroFootY) <= 5 && lookAheadX >= mv.x && lookAheadX <= mv.x + mv.w) {
          stillSupported = true;
          break;
        }
      }
    }
    if (!stillSupported && h.x < lvl.finishX - 45) {
      ctrl.wantJump = true;
    }
  }

  // 6. Mid-air double-jump if falling short of a high ledge on Stage 3 sky-islands
  if (!h.onGround && h.vy > 70 && h.airJumpsLeft > 0 && h.y > 142 && lvl.stageIndex === 2) {
    ctrl.wantJump = true;
  }

  // 7. Climb back onto platforms if on ground floor
  if (h.onGround && heroFootY >= Level.GROUND_Y - 4 && h.x > 130 && h.x < lvl.finishX - 60) {
    for (var k = 0; k < lvl.platforms.length; k++) {
      var pf = lvl.platforms[k];
      if (!pf.solid && pf.y < Level.GROUND_Y - 18 && pf.y >= Level.GROUND_Y - 68) {
        if (heroCenterX + 20 >= pf.x && heroCenterX <= pf.x + pf.w - 6) {
          ctrl.wantJump = true;
          break;
        }
      }
    }
  }

  // 8. Jump onto finish podium
  if (h.onGround && heroFootY >= Level.GROUND_Y - 4 && heroCenterX > lvl.finishX - 96 && heroCenterX < lvl.finishX - 36) {
    ctrl.wantJump = true;
  }

  // 9. Anti-stuck safeguard
  if (h.stuckTimer > 0.45 && h.onGround) {
    ctrl.wantJump = true;
    h.stuckTimer = 0;
  }

  return ctrl;
}

// =============================================================================
// SIMULATION STEP
// =============================================================================
function stepGame(state, rawDt) {
  var dt = Math.min(rawDt, 0.05);
  state.time += dt;

  // Drift clouds
  for (var c = 0; c < state.clouds.length; c++) {
    state.clouds[c].x -= state.clouds[c].speed * dt;
    if (state.clouds[c].x + state.clouds[c].w < -20) {
      state.clouds[c].x = 1260 + Math.random() * 140;
    }
  }

  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  updateParticlesAndPopups(state, dt);

  // Fade transition into next stage!
  if (state.phase === "transition") {
    state.phaseTimer += dt;
    if (state.phaseTimer < 0.42) {
      state.fadeAlpha = state.phaseTimer / 0.42;
    } else if (state.phaseTimer < 0.52) {
      if (state.fadeAlpha < 1) {
        state.fadeAlpha = 1;
        var nextRun = state.nextStageIndex === 0 ? state.runIndex + 1 : state.runIndex;
        loadStage(state, state.nextStageIndex, nextRun);
        state.phase = "transition";
        state.phaseTimer = 0.52;
      }
    } else if (state.phaseTimer < 0.94) {
      state.fadeAlpha = 1 - (state.phaseTimer - 0.52) / 0.42;
    } else {
      state.fadeAlpha = 0;
      state.phase = "running";
      state.phaseTimer = 0;
    }
    return;
  }

  // Victory celebration!
  if (state.phase === "victory") {
    state.phaseTimer += dt;
    var hv = state.hero;
    var podY = state.level.stageIndex === 2 ? 174 : (state.level.stageIndex === 3 ? 224 : 228);
    hv.vy += GRAVITY * dt;
    hv.y += hv.vy * dt;
    if (hv.y + hv.h >= podY) {
      hv.y = podY - hv.h;
      hv.vy = -175;
      hv.onGround = true;
      if (Math.random() < 0.72) {
        spawnBurst(state, state.level.finishX + (Math.random() - 0.5) * 65, podY - 75 + Math.random() * 45,
          Math.random() < 0.5 ? "green" : "accent", 10);
      }
    }
    if (state.phaseTimer > 2.9) {
      state.phase = "transition";
      state.phaseTimer = 0;
      state.nextStageIndex = (state.stageIndex + 1) % Level.STAGE_COUNT;
    }
    return;
  }

  // ---------------------------------------------------------------------------
  // RUNNING PHASE
  // ---------------------------------------------------------------------------
  state.runTime += dt;
  var h = state.hero;
  var lvl = state.level;

  if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
  if (h.jumpCooldown > 0) h.jumpCooldown = Math.max(0, h.jumpCooldown - dt);
  if (h.dashTimer > 0) h.dashTimer = Math.max(0, h.dashTimer - dt);
  if (h.dashCooldown > 0) h.dashCooldown = Math.max(0, h.dashCooldown - dt);
  if (state.input.jumpBuffer > 0) state.input.jumpBuffer = Math.max(0, state.input.jumpBuffer - dt);

  // Update moving platforms FIRST so riding hero moves seamlessly with them
  for (var mi = 0; mi < lvl.movers.length; mi++) {
    var mv = lvl.movers[mi];
    mv.prevX = mv.x;
    mv.x += mv.speed * mv.dir * dt;
    if (mv.x < mv.minX) { mv.x = mv.minX; mv.dir = 1; }
    if (mv.x + mv.w > mv.maxX) { mv.x = mv.maxX - mv.w; mv.dir = -1; }
  }

  // Update clock-hand pendulums
  for (var pi = 0; pi < lvl.pendulums.length; pi++) {
    lvl.pendulums[pi].angle += lvl.pendulums[pi].angularSpeed * dt;
  }

  // Gather controls (Manual Player vs Auto-AI)
  var moveDir = 0;
  var wantJump = false;
  var wantDash = false;

  if (state.manualMode) {
    if (state.input.left) moveDir -= 1;
    if (state.input.right) moveDir += 1;
    wantJump = state.input.jumpBuffer > 0;
    wantDash = state.input.dashPressed;
    state.input.dashPressed = false;
  } else {
    var ai = computeAiControls(state, dt);
    moveDir = ai.moveDir;
    wantJump = ai.wantJump;
    wantDash = ai.wantDash;
  }

  if (wantDash && h.dashCooldown <= 0 && h.dashTimer <= 0) {
    h.dashTimer = 0.28;
    h.dashCooldown = 0.85;
    h.vx = (moveDir !== 0 ? moveDir : h.facing) * DASH_SPEED;
    h.vy = Math.min(h.vy, 0) * 0.25;
    spawnBurst(state, h.x + h.w * 0.5, h.y + h.h * 0.5, "cyan", 8);
    spawnPopup(state, h.x + 8, h.y - 8, "DASH!", "cyan");
  }

  var targetSpeed = (h.dashTimer > 0 ? DASH_SPEED : RUN_SPEED) * (moveDir !== 0 ? moveDir : (h.dashTimer > 0 ? h.facing : 0));
  var accel = h.onGround ? 16 : 10;
  h.vx += (targetSpeed - h.vx) * Math.min(1, accel * dt);
  if (moveDir !== 0) h.facing = moveDir;

  if (h.onGround) {
    h.coyoteTime = 0.11;
    h.airJumpsLeft = 1;
    state.comboCount = 0;
  } else {
    h.coyoteTime = Math.max(0, h.coyoteTime - dt);
  }

  // Ground jump / Coyote jump / Double jump!
  if (wantJump && h.jumpCooldown <= 0) {
    if (h.coyoteTime > 0) {
      h.vy = JUMP_VEL;
      h.onGround = false;
      h.coyoteTime = 0;
      h.jumpCooldown = 0.14;
      state.input.jumpBuffer = 0;
      spawnDust(state, h.x + h.w * 0.5, h.y + h.h, 5);
    } else if (h.airJumpsLeft > 0) {
      h.vy = DOUBLE_JUMP_VEL;
      h.airJumpsLeft--;
      h.jumpCooldown = 0.16;
      state.input.jumpBuffer = 0;
      spawnBurst(state, h.x + h.w * 0.5, h.y + h.h, "cyan", 8);
    }
  }

  // Variable jump height cut when player releases Space early
  if (state.manualMode && state.input.jumpCut) {
    state.input.jumpCut = false;
    if (h.vy < -110) h.vy *= 0.52;
  }

  // Physics integration
  var prevBottom = h.y + h.h;
  var grav = h.dashTimer > 0 ? GRAVITY * 0.28 : GRAVITY;
  h.vy = Math.min(490, h.vy + grav * dt);
  h.x += h.vx * dt;
  h.y += h.vy * dt;

  // World bounds & Boss Arena barrier (finish flag stays locked until Chrono-Beetle falls!)
  if (h.x < 10) h.x = 10;
  var maxHeroX = lvl.worldWidth - h.w - 10;
  if (lvl.hasBoss && lvl.boss && lvl.boss.alive) {
    maxHeroX = Math.min(maxHeroX, 1272 - h.w);
  }
  if (h.x > maxHeroX) h.x = maxHeroX;

  // Platform landing (static platforms + moving platforms)
  var wasOnGround = h.onGround;
  h.onGround = false;
  if (h.vy >= 0) {
    var newBottom = h.y + h.h;
    for (var p = 0; p < lvl.platforms.length; p++) {
      var pl = lvl.platforms[p];
      if (h.x + h.w - 3 > pl.x && h.x + 3 < pl.x + pl.w) {
        if (prevBottom <= pl.y + 7 && newBottom >= pl.y) {
          h.y = pl.y - h.h;
          h.vy = 0;
          h.onGround = true;
          if (!wasOnGround) spawnDust(state, h.x + h.w * 0.5, pl.y, 4);
          break;
        }
      }
    }
    if (!h.onGround) {
      for (var m = 0; m < lvl.movers.length; m++) {
        var mvp = lvl.movers[m];
        if (h.x + h.w - 3 > mvp.x && h.x + 3 < mvp.x + mvp.w) {
          if (prevBottom <= mvp.y + 7 && newBottom >= mvp.y) {
            h.y = mvp.y - h.h;
            h.x += (mvp.x - mvp.prevX); // carry hero along with moving platform!
            h.vy = 0;
            h.onGround = true;
            if (!wasOnGround) spawnDust(state, h.x + h.w * 0.5, mvp.y, 4);
            break;
          }
        }
      }
    }
  }

  // Stuck detector (AI only)
  if (!state.manualMode) {
    if (Math.abs(h.x - h.lastX) < 1.2) h.stuckTimer += dt;
    else { h.stuckTimer = 0; h.lastX = h.x; }
  }

  // Running animation & afterimages
  if (h.onGround && Math.abs(h.vx) > 20) {
    h.animTimer += dt * (h.dashTimer > 0 ? 16 : 10);
    if (Math.random() < 0.16) spawnDust(state, h.x + 4, h.y + h.h, 1);
  }
  if (h.dashTimer > 0 || h.vy < -320) {
    if (Math.floor(state.time * 42) % 2 === 0) {
      state.afterimages.push({ x: h.x, y: h.y, facing: h.facing, life: 0.22, maxLife: 0.22 });
    }
  }

  // Spring pads
  for (var s = 0; s < lvl.springs.length; s++) {
    var sp = lvl.springs[s];
    if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
    if (rectsOverlap(h.x + 2, h.y + h.h - 8, h.w - 4, 10, sp.x - 2, sp.y - 2, sp.w + 4, sp.h + 4)) {
      if (h.vy >= -20) {
        h.vy = SPRING_VEL;
        h.onGround = false;
        h.airJumpsLeft = 1;
        sp.cooldown = 0.35;
        spawnBurst(state, sp.x + sp.w * 0.5, sp.y, "cyan", 8);
        spawnPopup(state, sp.x + 6, sp.y - 10, "BOOST!", "cyan");
      }
    }
  }

  // Turbo Boost Chevron Pads
  for (var bp = 0; bp < lvl.boostPads.length; bp++) {
    var pad = lvl.boostPads[bp];
    if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);
    if (pad.cooldown <= 0 && rectsOverlap(h.x, h.y + h.h - 10, h.w, 12, pad.x, pad.y - 2, pad.w, pad.h + 4)) {
      pad.cooldown = 0.7;
      h.dashTimer = 0.55;
      h.vx = DASH_SPEED;
      h.facing = 1;
      spawnBurst(state, pad.x + pad.w * 0.5, pad.y, "cyan", 10);
      spawnPopup(state, pad.x + 12, pad.y - 10, "TURBO>>>", "cyan");
    }
  }

  // Collectible package gems
  for (var g = 0; g < lvl.gems.length; g++) {
    var gem = lvl.gems[g];
    if (gem.collected) continue;
    var gy = gem.y + Math.sin(state.time * 4 + gem.bobPhase) * 3;
    if (rectsOverlap(h.x, h.y, h.w, h.h, gem.x - 6, gy - 6, 14, 14)) {
      gem.collected = true;
      state.pkgsCollected++;
      spawnBurst(state, gem.x, gy, "green", 7);
      if (state.pkgsCollected % 4 === 0) spawnPopup(state, gem.x, gy - 6, "+PKG", "green");
    }
  }

  // Light up OMARCHY letters as the runner passes/conquers each one
  for (var li = 0; li < lvl.letters.length; li++) {
    var lt = lvl.letters[li];
    var lk = lt.ch.toLowerCase();
    if (!state.litLetters[lk] && (h.x + h.w * 0.5) >= lt.x + lt.w * 0.35) {
      state.litLetters[lk] = true;
      spawnBurst(state, lt.x + lt.w * 0.5, 152, "green", 6);
    }
  }

  // Pendulum collisions
  updatePendulumCollisions(state);

  // Enemies & Stage 4 Boss
  updateEnemies(state, dt);
  if (lvl.hasBoss && lvl.boss) updateBoss(state, dt);

  // Giant Pursuing Clock ("TIME")
  if (lvl.hasChaser) {
    var ch = state.chaser;
    ch.angle += dt * 4.4;
    // In Stage 4 Boss Arena, park the giant clock menacingly on the left wall of the arena!
    if (lvl.hasBoss && h.x >= lvl.boss.arenaStartX - 30) {
      var parkX = lvl.boss.arenaStartX - 42;
      ch.x += (parkX - ch.x) * Math.min(1, 3 * dt);
      ch.y = 148 + Math.sin(state.time * 2.5) * 10;
    } else {
      var targetGap = 158;
      var distBehind = h.x - ch.x;
      var chSpeed = ch.speed;
      if (distBehind > targetGap + 45) chSpeed = RUN_SPEED * 1.18;
      else if (distBehind < 105) chSpeed = ch.speed * 0.82;
      ch.x += chSpeed * dt;
      ch.y = 166 + Math.sin(state.time * 2.2) * 14;

      if (h.invulnTimer <= 0 && (h.x - ch.x) < ch.radius - 6) {
        h.invulnTimer = 1.1;
        h.dashTimer = 0.65;
        h.vy = -210;
        ch.x -= 48;
        triggerShake(state, 4, 0.22);
        spawnBurst(state, h.x, h.y + 12, "yellow", 12);
        spawnPopup(state, h.x + 6, h.y - 10, "BEAT TIME!", "yellow");
      }
    }
  }

  // Finish flag check (unlocked once boss is defeated in Stage 4)
  var finishUnlocked = !lvl.hasBoss || !lvl.boss || !lvl.boss.alive;
  if (finishUnlocked && h.x + h.w >= lvl.finishX) {
    state.phase = "victory";
    state.phaseTimer = 0;
    var best = state.bestTimes[lvl.code];
    if (!best || state.runTime < best) {
      state.bestTimes[lvl.code] = state.runTime;
    }
    var allL = ["o", "m", "a", "r", "c", "h", "y"];
    for (var L = 0; L < allL.length; L++) state.litLetters[allL[L]] = true;
    triggerShake(state, 4, 0.26);
    spawnBurst(state, lvl.finishX, 175, "green", 26);
    spawnBurst(state, lvl.finishX, 155, "accent", 20);
    spawnPopup(state, lvl.finishX - 24, 146, "STAGE CLEAR!", "green");
  }

  // Smooth camera tracking
  var desiredCam = h.x - state.viewW * 0.36;
  if (lvl.hasBoss && lvl.boss && lvl.boss.alive && h.x >= lvl.boss.arenaStartX - 30) {
    // Frame the entire Chrono-Beetle Boss Arena cleanly!
    desiredCam = Math.max(desiredCam, lvl.boss.arenaStartX - 24);
  }
  var maxCam = Math.max(0, lvl.worldWidth - state.viewW);
  desiredCam = Math.max(0, Math.min(maxCam, desiredCam));
  state.cameraX += (desiredCam - state.cameraX) * Math.min(1, 6.5 * dt);
}

function updatePendulumCollisions(state) {
  var h = state.hero;
  if (h.invulnTimer > 0) return;
  var pens = state.level.pendulums;
  for (var i = 0; i < pens.length; i++) {
    var pen = pens[i];
    for (var o = 1; o <= pen.orbs; o++) {
      var dist = (pen.length / pen.orbs) * o;
      var ox = pen.cx + Math.cos(pen.angle) * dist;
      var oy = pen.cy + Math.sin(pen.angle) * dist;
      if (rectsOverlap(h.x + 4, h.y + 4, h.w - 8, h.h - 6, ox - 4, oy - 4, 8, 8)) {
        hurtHero(state, "TIME HIT!");
        return;
      }
    }
  }
}

function hurtHero(state, label) {
  var h = state.hero;
  h.invulnTimer = 1.15;
  h.vy = -195;
  h.dashTimer = 0.35;
  state.comboCount = 0;
  triggerShake(state, 3.5, 0.2);
  spawnBurst(state, h.x + h.w * 0.5, h.y + h.h * 0.5, "red", 12);
  spawnPopup(state, h.x, h.y - 8, label || "HOTFIX!", "red");
}

function updateEnemies(state, dt) {
  var h = state.hero;
  var enemies = state.level.enemies;

  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive) continue;
    e.anim += dt * 7;

    if (e.kind === "bug") {
      e.x += e.vx * dt;
      if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
      if (e.x + e.w > e.maxX) { e.x = e.maxX - e.w; e.vx = -Math.abs(e.speed); }
    } else if (e.kind === "glitch") {
      e.y = e.baseY + Math.sin(state.time * e.freq + e.phase) * e.amp;
      e.x = e.baseX + Math.cos(state.time * 1.6 + e.phase) * 8;
    } else if (e.kind === "slime") {
      e.x += e.vx * dt;
      if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
      if (e.x + e.w > e.maxX) { e.x = e.maxX - e.w; e.vx = -Math.abs(e.speed); }
      e.hopTimer -= dt;
      if (e.hopTimer <= 0 && e.y + e.h >= e.groundY - 1) {
        e.vy = -140;
        e.hopTimer = 0.9 + Math.random() * 0.7;
      }
      e.vy += 580 * dt;
      e.y += e.vy * dt;
      if (e.y + e.h > e.groundY) { e.y = e.groundY - e.h; e.vy = 0; }
    } else if (e.kind === "saw") {
      e.x += e.vx * dt;
      if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
      if (e.x + e.w > e.maxX) { e.x = e.maxX - e.w; e.vx = -Math.abs(e.speed); }
    } else if (e.kind === "clock") {
      e.x += e.vx * dt;
      if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
      if (e.x + e.w > e.maxX) { e.x = e.maxX - e.w; e.vx = -Math.abs(e.speed); }
      if (e.bouncy) {
        e.bounceTimer -= dt;
        if (e.bounceTimer <= 0 && e.y + e.h >= e.groundY - 1) {
          e.vy = -165;
          e.bounceTimer = 1.1 + Math.random() * 0.6;
        }
        e.vy += 620 * dt;
        e.y += e.vy * dt;
        if (e.y + e.h > e.groundY) { e.y = e.groundY - e.h; e.vy = 0; }
      }
    } else if (e.kind === "swooper") {
      var distHero = (e.x + e.w * 0.5) - (h.x + h.w * 0.5);
      if (e.state === "hover") {
        e.y = e.baseY + Math.sin(state.time * 3 + e.baseX) * 6;
        if (distHero > -20 && distHero < 145) {
          e.state = "dive";
          e.vx = -52;
          e.vy = 148;
        }
      } else if (e.state === "dive") {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy -= 170 * dt; // swooping curve!
        if (e.y < e.baseY - 4 || e.vy < -95) {
          e.state = "recover";
        }
      } else {
        e.x += (e.baseX - e.x) * Math.min(1, 2.5 * dt);
        e.y += (e.baseY - e.y) * Math.min(1, 3.0 * dt);
        if (Math.abs(e.y - e.baseY) < 4) e.state = "hover";
      }
    }

    // Hero vs Enemy collision
    if (rectsOverlap(h.x + 3, h.y + 2, h.w - 6, h.h - 2, e.x + 2, e.y + 2, e.w - 4, e.h - 4)) {
      var isStomp = (h.vy > 15) && ((h.y + h.h) < (e.y + e.h * 0.72));
      var isDashSmash = h.dashTimer > 0 && (e.kind === "bug" || e.kind === "glitch" || e.kind === "slime");

      if (e.kind === "saw") {
        // Kernel-Panic sawblade is always lethal (must jump over!)
        if (h.invulnTimer <= 0) hurtHero(state, "PANIC!");
      } else if ((isStomp || isDashSmash) && (e.kind === "bug" || e.kind === "glitch" || e.kind === "slime" || e.kind === "swooper")) {
        e.alive = false;
        state.bugsSquashed++;
        state.comboCount++;
        if (isStomp) {
          h.vy = STOMP_VEL;
          h.onGround = false;
          h.airJumpsLeft = 1;
        }
        triggerShake(state, 3, 0.16);
        var burstCol = e.kind === "slime" ? "green" : (e.kind === "glitch" ? "magenta" : (e.kind === "swooper" ? "yellow" : "red"));
        var msg = state.comboCount >= 2 ? (state.comboCount + "x COMBO!") :
                  (e.kind === "slime" ? "MEM FREED!" : (e.kind === "glitch" ? "PATCHED!" : (e.kind === "swooper" ? "TIMEOUT!" : "BUG FIXED!")));
        spawnBurst(state, e.x + e.w * 0.5, e.y + e.h * 0.5, burstCol, 14);
        spawnPopup(state, e.x, e.y - 6, msg, "green");
      } else if (isStomp && e.kind === "clock") {
        h.vy = STOMP_VEL * 1.12;
        h.onGround = false;
        h.airJumpsLeft = 1;
        h.dashTimer = 0.4;
        triggerShake(state, 2.5, 0.12);
        spawnBurst(state, e.x + e.w * 0.5, e.y, "yellow", 10);
        spawnPopup(state, e.x - 4, e.y - 8, "SNOOZED!", "yellow");
      } else if (h.invulnTimer <= 0) {
        hurtHero(state, e.kind === "clock" || e.kind === "swooper" ? "TICK!" : "HOTFIX!");
      }
    }
  }
}

function updateBoss(state, dt) {
  var b = state.level.boss;
  var h = state.hero;
  if (!b.alive) return;

  b.anim += dt * 7;
  if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);

  // Only engage once hero nears the Boss Arena
  if (h.x < b.arenaStartX - 90) return;

  // Boss patrol & hops
  var enraged = (b.hp === 1) ? 1.35 : (b.hp === 2 ? 1.15 : 1.0);
  b.x += b.vx * enraged * dt;
  if (b.x < b.minX) { b.x = b.minX; b.vx = Math.abs(b.vx); }
  if (b.x + b.w > b.maxX) { b.x = b.maxX - b.w; b.vx = -Math.abs(b.vx); }

  b.hopTimer -= dt;
  if (b.hopTimer <= 0 && b.y + b.h >= Level.GROUND_Y - 1) {
    b.vy = -210;
    b.hopTimer = 1.6 / enraged;
    spawnDust(state, b.x + b.w * 0.5, Level.GROUND_Y, 6);
  }
  b.vy += 650 * dt;
  b.y += b.vy * dt;
  if (b.y + b.h > Level.GROUND_Y) { b.y = Level.GROUND_Y - b.h; b.vy = 0; }

  // Hero vs Chrono-Beetle Boss collision
  if (rectsOverlap(h.x + 2, h.y + 2, h.w - 4, h.h - 2, b.x + 3, b.y + 2, b.w - 6, b.h - 2)) {
    var isStomp = (h.vy > 10) && ((h.y + h.h) < (b.y + b.h * 0.62));
    if (isStomp && b.hurtTimer <= 0) {
      b.hp--;
      b.hurtTimer = 0.95;
      h.vy = STOMP_VEL * 1.15;
      h.onGround = false;
      h.airJumpsLeft = 1;
      triggerShake(state, 5, 0.26);
      spawnBurst(state, b.x + b.w * 0.5, b.y + 8, "yellow", 18);

      if (b.hp <= 0) {
        b.alive = false;
        state.bugsSquashed += 5;
        triggerShake(state, 7, 0.4);
        spawnBurst(state, b.x + b.w * 0.5, b.y + b.h * 0.5, "red", 28);
        spawnBurst(state, b.x + b.w * 0.5, b.y + b.h * 0.5, "green", 24);
        spawnPopup(state, b.x + 12, b.y - 10, "CHRONO-BUG FIXED!", "green");
      } else {
        spawnPopup(state, b.x + 16, b.y - 8, "HIT! (" + b.hp + " LEFT)", "yellow");
      }
    } else if (h.invulnTimer <= 0 && b.hurtTimer <= 0) {
      hurtHero(state, "CRUSHED!");
    }
  }
}

function updateParticlesAndPopups(state, dt) {
  for (var i = state.particles.length - 1; i >= 0; i--) {
    var pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  for (var j = state.popups.length - 1; j >= 0; j--) {
    var pop = state.popups[j];
    pop.life -= dt;
    if (pop.life <= 0) { state.popups.splice(j, 1); continue; }
    pop.y += pop.vy * dt;
  }
  for (var a = state.afterimages.length - 1; a >= 0; a--) {
    var ai = state.afterimages[a];
    ai.life -= dt;
    if (ai.life <= 0) state.afterimages.splice(a, 1);
  }
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function paletteByKey(pal, key) {
  switch (key) {
    case "accent": return pal.accent;
    case "red": return pal.brightRed;
    case "yellow": return pal.brightYellow;
    case "green": return pal.brightGreen;
    case "cyan": return pal.brightCyan;
    case "magenta": return pal.brightMagenta;
    case "muted": return pal.muted;
    default: return pal.brightFg;
  }
}

function formatClock(sec) {
  var s = Math.max(0, sec);
  var mins = Math.floor(s / 60);
  var rem = s - mins * 60;
  var whole = Math.floor(rem);
  var hundredths = Math.floor((rem - whole) * 100);
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  return p2(mins) + ":" + p2(whole) + "." + p2(hundredths);
}

// =============================================================================
// RENDERER (Crisp Retro Pixel-Art Canvas, Theme-Adaptive across all 4 Stages)
// =============================================================================
function renderGame(ctx, width, height, state, pal) {
  if (width <= 0 || height <= 0) return;

  var scale = height / Level.WORLD_HEIGHT;
  var viewW = width / scale;
  state.viewW = Math.min(state.level.worldWidth, viewW);
  state.viewH = Level.WORLD_HEIGHT;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Sky backdrop gradient
  var skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, pal.darkerBg);
  skyGrad.addColorStop(0.75, pal.bg);
  skyGrad.addColorStop(1, pal.darkBg);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.scale(scale, scale);

  var shakeX = 0, shakeY = 0;
  if (state.shakeTime > 0) {
    shakeX = (Math.random() - 0.5) * state.shakeMag * 2;
    shakeY = (Math.random() - 0.5) * state.shakeMag * 2;
  }

  // 2. Stage-themed parallax backdrop
  drawBackdrop(ctx, state, pal, viewW);

  // World-space transform
  ctx.save();
  ctx.translate(Math.round(-state.cameraX + shakeX), Math.round(shakeY));

  drawGround(ctx, state, pal);
  drawLevelBlocks(ctx, state, pal);
  drawMovers(ctx, state, pal);
  drawFinishBeacon(ctx, state, pal);
  drawSpringsAndBoosts(ctx, state, pal);
  drawPendulums(ctx, state, pal);
  drawGems(ctx, state, pal);
  drawEnemies(ctx, state, pal);
  if (state.level.hasBoss && state.level.boss) drawBoss(ctx, state, pal);
  drawHero(ctx, state, pal);
  if (state.level.hasChaser) drawChaserClock(ctx, state, pal);
  drawParticlesAndPopups(ctx, state, pal);

  ctx.restore();

  // Top Arcade HUD + Boss HP Bar + Playable Mode Hint Strip
  drawHud(ctx, state, pal, viewW);
  if (state.level.hasBoss && state.level.boss && state.level.boss.alive && state.hero.x >= state.level.boss.arenaStartX - 60) {
    drawBossHealthBar(ctx, state, pal, viewW);
  }
  if (state.manualMode) {
    drawPlayHintBar(ctx, pal, viewW);
  }
  if (state.phase === "victory") {
    drawVictoryBanner(ctx, state, pal, viewW);
  }

  // Subtle retro scanlines
  ctx.fillStyle = pal.isLight ? "rgba(0,0,0,0.022)" : "rgba(0,0,0,0.075)";
  for (var sl = 0; sl < Level.WORLD_HEIGHT; sl += 4) {
    ctx.fillRect(0, sl, viewW, 1);
  }

  if (state.fadeAlpha > 0.01) {
    ctx.globalAlpha = Math.max(0, Math.min(1, state.fadeAlpha));
    ctx.fillStyle = pal.darkerBg;
    ctx.fillRect(0, 0, viewW, Level.WORLD_HEIGHT);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawBackdrop(ctx, state, pal, viewW) {
  var style = state.level.backdropStyle;

  if (!pal.isLight) {
    for (var i = 0; i < state.stars.length; i++) {
      var st = state.stars[i];
      var sx = ((st.x - state.cameraX * 0.12) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20;
      var tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * 2.5 + st.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = (i % 7 === 0) ? pal.accent : pal.fg;
      ctx.fillRect(Math.round(sx), st.y, st.size, st.size);
    }
    ctx.globalAlpha = 1;
  }

  // Pixel clouds (bright white in light mode, subtle dusk clouds in dark mode)
  ctx.globalAlpha = pal.isLight ? 0.75 : (style === "skyislands" ? 0.24 : 0.15);
  ctx.fillStyle = pal.isLight ? "#ffffff" : pal.muted;
  for (var c = 0; c < state.clouds.length; c++) {
    var cl = state.clouds[c];
    var cx = ((cl.x - state.cameraX * 0.18) % (viewW + 160) + (viewW + 160)) % (viewW + 160) - 80;
    ctx.fillRect(Math.round(cx), cl.y, cl.w, 8);
    ctx.fillRect(Math.round(cx + 8), cl.y - 6, cl.w - 16, 6);
  }
  ctx.globalAlpha = 1;

  // Stage-specific distant silhouette!
  if (style === "skyline") {
    ctx.fillStyle = pal.lightBg;
    ctx.globalAlpha = pal.isLight ? 0.55 : 0.45;
    var step = 56;
    var offset = -(state.cameraX * 0.28) % step;
    for (var bx = offset - step; bx < viewW + step; bx += step) {
      var idx = Math.abs(Math.floor((bx - offset + state.cameraX * 0.28) / step));
      var bh = 36 + ((idx * 29) % 44);
      ctx.fillRect(Math.round(bx), Level.GROUND_Y - bh, step - 6, bh);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = pal.isLight ? 0.20 : 0.18;
      for (var wy = Level.GROUND_Y - bh + 6; wy < Level.GROUND_Y - 10; wy += 10) {
        ctx.fillRect(Math.round(bx + 8), wy, 4, 4);
        ctx.fillRect(Math.round(bx + 22), wy, 4, 4);
      }
      ctx.fillStyle = pal.lightBg;
      ctx.globalAlpha = pal.isLight ? 0.55 : 0.45;
    }
    ctx.globalAlpha = 1;
  } else if (style === "citadel") {
    // Distant fortress battlements & arches
    ctx.fillStyle = pal.lightBg;
    ctx.globalAlpha = pal.isLight ? 0.5 : 0.4;
    var cStep = 84;
    var cOff = -(state.cameraX * 0.24) % cStep;
    for (var tx = cOff - cStep; tx < viewW + cStep; tx += cStep) {
      ctx.fillRect(Math.round(tx), Level.GROUND_Y - 76, 44, 76);
      ctx.fillRect(Math.round(tx - 4), Level.GROUND_Y - 84, 12, 8);
      ctx.fillRect(Math.round(tx + 16), Level.GROUND_Y - 84, 12, 8);
      ctx.fillRect(Math.round(tx + 36), Level.GROUND_Y - 84, 12, 8);
      ctx.fillRect(Math.round(tx + 44), Level.GROUND_Y - 46, 40, 46);
    }
    ctx.globalAlpha = 1;
  } else if (style === "skyislands") {
    // Subtle retro synth/compile horizon grid at the bottom!
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = pal.isLight ? 0.16 : 0.18;
    ctx.lineWidth = 1;
    for (var gy = 186; gy < Level.GROUND_Y; gy += 14) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(viewW, gy);
      ctx.stroke();
    }
    var gOff = -(state.cameraX * 0.35) % 32;
    for (var gx = gOff - 32; gx < viewW + 32; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, 186);
      ctx.lineTo(gx, Level.GROUND_Y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style === "clockwork") {
    // Giant slow-turning clockwork gears in the background!
    var gears = [
      { x: 120, y: 120, r: 44, spd: 0.4 },
      { x: 260, y: 184, r: 58, spd: -0.3 },
      { x: 430, y: 112, r: 48, spd: 0.35 }
    ];
    ctx.strokeStyle = pal.yellow;
    ctx.globalAlpha = pal.isLight ? 0.22 : 0.15;
    for (var gi = 0; gi < gears.length; gi++) {
      var gr = gears[gi];
      var gx2 = ((gr.x - state.cameraX * 0.18) % (viewW + 120) + (viewW + 120)) % (viewW + 120) - 60;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(gx2, gr.y, gr.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (var sp = 0; sp < 8; sp++) {
        var ang = state.time * gr.spd + (sp / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(gx2, gr.y);
        ctx.lineTo(gx2 + Math.cos(ang) * (gr.r + 7), gr.y + Math.sin(ang) * (gr.r + 7));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawGround(ctx, state, pal) {
  var w = state.level.worldWidth;
  ctx.fillStyle = pal.darkBg;
  ctx.fillRect(0, Level.GROUND_Y, w, Level.WORLD_HEIGHT - Level.GROUND_Y);

  ctx.fillStyle = pal.muted;
  ctx.fillRect(0, Level.GROUND_Y, w, 3);
  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, Level.GROUND_Y, w, 1);
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.lightBg;
  for (var x = 0; x < w; x += 24) {
    ctx.fillRect(x + 2, Level.GROUND_Y + 6, 20, 8);
    ctx.fillRect(x + 14, Level.GROUND_Y + 17, 20, 8);
  }
}

function drawLevelBlocks(ctx, state, pal) {
  var blocks = state.level.blocks;

  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];
    var isLit = b.letter && b.letter.length === 1 && !!state.litLetters[b.letter];
    var isLogo = b.letter === "logo";
    var isFinish = b.letter === "finish";

    ctx.fillStyle = pal.darkerBg;
    ctx.globalAlpha = pal.isLight ? 0.20 : 0.55;
    ctx.fillRect(b.x + 4, b.y + 4, b.w, b.h);
    ctx.globalAlpha = 1;

    ctx.fillStyle = isLogo || isFinish ? pal.selection : pal.lightBg;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = pal.bg;
    ctx.globalAlpha = 0.55;
    for (var sy = b.y + 8; sy < b.y + b.h - 2; sy += 8) {
      ctx.fillRect(b.x + 2, sy, b.w - 4, 1);
    }
    for (var sx = b.x + 12; sx < b.x + b.w - 2; sx += 16) {
      ctx.fillRect(sx, b.y + 2, 1, b.h - 4);
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = isLit ? pal.green : (isLogo ? pal.accent : pal.fg);
    ctx.globalAlpha = isLit ? 0.92 : (isLogo ? 0.85 : 0.55);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(b.x + 0.75, b.y + 0.75, b.w - 1.5, b.h - 1.5);
    ctx.globalAlpha = 1;

    if (b.walkable) {
      ctx.fillStyle = isLit ? pal.green : (isFinish ? pal.brightGreen : pal.accent);
      ctx.fillRect(b.x, b.y, b.w, 3);
      ctx.fillStyle = pal.isLight ? "#ffffff" : pal.brightFg;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(b.x + 2, b.y, b.w - 4, 1);
      ctx.globalAlpha = 1;
    }

    if (isFinish) {
      for (var cx = b.x + 4; cx < b.x + b.w - 8; cx += 12) {
        ctx.fillStyle = pal.brightFg;
        ctx.fillRect(cx, b.y + 6, 6, 6);
        ctx.fillRect(cx + 6, b.y + 12, 6, 6);
      }
    }
  }

  // Stage 4 compact O-M-A-R-C-H-Y pillar letter emblems
  if (state.level.stageIndex === 3) {
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    for (var li = 0; li < state.level.letters.length; li++) {
      var lt = state.level.letters[li];
      var lk = lt.ch.toLowerCase();
      var py = (li % 2 === 0) ? 174 : 150;
      ctx.fillStyle = state.litLetters[lk] ? pal.brightGreen : pal.accent;
      ctx.fillText(lt.ch, lt.x + lt.w * 0.5, py + 34);
    }
    ctx.textAlign = "left";
  }
}

function drawMovers(ctx, state, pal) {
  var movers = state.level.movers;
  for (var i = 0; i < movers.length; i++) {
    var mv = movers[i];
    // Dashed track line
    ctx.strokeStyle = pal.muted;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mv.minX + 6, mv.y + mv.h * 0.5);
    ctx.lineTo(mv.maxX - 6, mv.y + mv.h * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.selection;
    ctx.fillRect(Math.round(mv.x), mv.y, mv.w, mv.h);
    ctx.fillStyle = pal.brightCyan;
    ctx.fillRect(Math.round(mv.x), mv.y, mv.w, 3);
    ctx.strokeStyle = pal.cyan;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(mv.x) + 0.75, mv.y + 0.75, mv.w - 1.5, mv.h - 1.5);
  }
}

function drawFinishBeacon(ctx, state, pal) {
  var fx = state.level.finishX;
  var podY = state.level.stageIndex === 2 ? 174 : (state.level.stageIndex === 3 ? 224 : 228);
  var poleTop = podY - 98;
  var locked = state.level.hasBoss && state.level.boss && state.level.boss.alive;

  // Boss barrier laser gate if Chrono-Beetle is still alive!
  if (locked) {
    ctx.fillStyle = pal.brightRed;
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(state.time * 12);
    ctx.fillRect(1274, 90, 6, Level.GROUND_Y - 90);
    ctx.globalAlpha = 1;
  }

  var pulse = 0.25 + 0.15 * Math.sin(state.time * 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = locked ? pal.red : (state.phase === "victory" ? pal.brightGreen : pal.accent);
  ctx.fillRect(fx - 10, poleTop - 8, 24, 24);
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.brightFg;
  ctx.fillRect(fx, poleTop, 4, podY - poleTop);
  ctx.fillStyle = pal.yellow;
  ctx.fillRect(fx - 2, poleTop - 6, 8, 6);

  var wave = Math.sin(state.time * 7) * 2;
  ctx.fillStyle = locked ? pal.red : (state.phase === "victory" ? pal.green : (state.level.stageIndex === 3 ? pal.yellow : pal.accent));
  ctx.fillRect(fx + 4, poleTop + 4, 28, 16);
  ctx.fillRect(fx + 32, poleTop + 4 + wave, 10, 14);

  ctx.fillStyle = pal.isLight ? pal.fg : pal.darkerBg;
  ctx.fillRect(fx + 10, poleTop + 7, 10, 10);
  ctx.fillStyle = pal.isLight ? pal.bg : pal.brightFg;
  ctx.fillRect(fx + 12, poleTop + 9, 6, 6);
}

function drawSpringsAndBoosts(ctx, state, pal) {
  var springs = state.level.springs;
  for (var i = 0; i < springs.length; i++) {
    var sp = springs[i];
    Sprites.drawSprite(ctx, sp.cooldown > 0 ? Sprites.SPRING_BOUNCE : Sprites.SPRING_IDLE, sp.x, sp.y + (sp.cooldown > 0 ? -3 : 0), 2, pal, false);
  }
  var pads = state.level.boostPads;
  var bf = Math.floor(state.time * 8) % 2;
  for (var b = 0; b < pads.length; b++) {
    var pad = pads[b];
    Sprites.drawSprite(ctx, bf === 0 ? Sprites.BOOST_PAD_1 : Sprites.BOOST_PAD_2, pad.x, pad.y, 2, pal, false);
  }
}

function drawPendulums(ctx, state, pal) {
  var pens = state.level.pendulums;
  for (var i = 0; i < pens.length; i++) {
    var pen = pens[i];
    // Clock hub
    ctx.fillStyle = pal.yellow;
    ctx.beginPath();
    ctx.arc(pen.cx, pen.cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.isLight ? pal.fg : pal.darkerBg;
    ctx.fillRect(pen.cx - 2, pen.cy - 2, 4, 4);

    // Spinning glowing time orbs (like classic arcade firebars!)
    for (var o = 1; o <= pen.orbs; o++) {
      var dist = (pen.length / pen.orbs) * o;
      var ox = pen.cx + Math.cos(pen.angle) * dist;
      var oy = pen.cy + Math.sin(pen.angle) * dist;
      ctx.fillStyle = (o === pen.orbs) ? pal.brightRed : pal.brightYellow;
      ctx.beginPath();
      ctx.arc(ox, oy, o === pen.orbs ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGems(ctx, state, pal) {
  var gems = state.level.gems;
  var frame = Math.floor(state.time * 5) % 2;
  for (var i = 0; i < gems.length; i++) {
    var g = gems[i];
    if (g.collected) continue;
    var gy = g.y + Math.sin(state.time * 4 + g.bobPhase) * 3;
    Sprites.drawSprite(ctx, frame === 0 ? Sprites.PKG_GEM_1 : Sprites.PKG_GEM_2, g.x - 6, gy - 6, 1.5, pal, false);
  }
}

function drawEnemies(ctx, state, pal) {
  var enemies = state.level.enemies;
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive) continue;
    var f = Math.floor(e.anim) % 2;

    if (e.kind === "bug") {
      Sprites.drawSprite(ctx, f === 0 ? Sprites.BUG_WALK_1 : Sprites.BUG_WALK_2, e.x, e.y, 2, pal, e.vx < 0);
    } else if (e.kind === "glitch") {
      var jx = (Math.floor(state.time * 18 + i) % 9 === 0) ? 2 : 0;
      Sprites.drawSprite(ctx, f === 0 ? Sprites.GLITCH_BUG_1 : Sprites.GLITCH_BUG_2, e.x + jx, e.y, 2, pal, false);
    } else if (e.kind === "slime") {
      Sprites.drawSprite(ctx, f === 0 ? Sprites.SLIME_1 : Sprites.SLIME_2, e.x, e.y, 2, pal, e.vx < 0);
    } else if (e.kind === "saw") {
      // Glowing rail line under the sawblade
      ctx.fillStyle = pal.red;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(e.minX, e.railY - 2, e.maxX - e.minX, 2);
      ctx.globalAlpha = 1;
      Sprites.drawSprite(ctx, f === 0 ? Sprites.SAW_1 : Sprites.SAW_2, e.x, e.y, 2, pal, false);
    } else if (e.kind === "swooper") {
      Sprites.drawSprite(ctx, f === 0 ? Sprites.SWOOPER_1 : Sprites.SWOOPER_2, e.x, e.y, 2, pal, e.vx > 0);
    } else if (e.kind === "clock") {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = pal.yellow;
      ctx.fillRect(e.x + 2, e.groundY - 2, e.w - 4, 2);
      ctx.globalAlpha = 1;
      Sprites.drawSprite(ctx, f === 0 ? Sprites.CLOCK_1 : Sprites.CLOCK_2, e.x, e.y, 2, pal, e.vx > 0);
    }
  }
}

function drawBoss(ctx, state, pal) {
  var b = state.level.boss;
  if (!b.alive) return;
  if (b.hurtTimer > 0 && Math.floor(state.time * 22) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  var f = Math.floor(b.anim) % 2;
  Sprites.drawSprite(ctx, f === 0 ? Sprites.BOSS_1 : Sprites.BOSS_2, b.x, b.y, 2, pal, b.vx > 0);
  ctx.globalAlpha = 1;
}

function drawHero(ctx, state, pal) {
  var h = state.hero;

  for (var a = 0; a < state.afterimages.length; a++) {
    var ai = state.afterimages[a];
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.35;
    Sprites.drawSprite(ctx, Sprites.HERO_DASH, ai.x - 1, ai.y, 2, pal, ai.facing < 0);
  }
  ctx.globalAlpha = 1;

  if (h.invulnTimer > 0 && Math.floor(state.time * 18) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  var sprite;
  if (h.dashTimer > 0) {
    sprite = Sprites.HERO_DASH;
  } else if (!h.onGround) {
    sprite = h.vy < 0 ? Sprites.HERO_JUMP : Sprites.HERO_FALL;
  } else if (Math.abs(h.vx) < 12) {
    sprite = Sprites.HERO_RUN_2;
  } else {
    var f = Math.floor(h.animTimer) % 3;
    sprite = f === 0 ? Sprites.HERO_RUN_1 : (f === 1 ? Sprites.HERO_RUN_2 : Sprites.HERO_RUN_3);
  }
  Sprites.drawSprite(ctx, sprite, h.x - 1, h.y, 2, pal, h.facing < 0);
  ctx.globalAlpha = 1;
}

function drawChaserClock(ctx, state, pal) {
  var ch = state.chaser;
  var cx = Math.round(ch.x);
  var cy = Math.round(ch.y);
  var r = ch.radius;

  var auraGrad = ctx.createLinearGradient(cx - r * 2.4, 0, cx, 0);
  auraGrad.addColorStop(0, "rgba(0,0,0,0)");
  auraGrad.addColorStop(0.7, pal.yellow);
  auraGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = pal.isLight ? 0.18 : 0.16;
  ctx.fillStyle = auraGrad;
  ctx.fillRect(cx - r * 2.4, 24, r * 2.4, Level.GROUND_Y - 24);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.orange;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.45 + 0.25 * Math.sin(state.time * 8);
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6 + Math.sin(state.time * 6) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.red;
  ctx.beginPath();
  ctx.arc(cx - r * 0.62, cy - r * 0.72, 11, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.62, cy - r * 0.72, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.yellow;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.isLight ? pal.bg : pal.darkerBg;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.isLight ? pal.fg : pal.brightFg;
  for (var t = 0; t < 12; t++) {
    var ang = (t / 12) * Math.PI * 2;
    var tx = cx + Math.cos(ang) * (r - 12);
    var ty = cy + Math.sin(ang) * (r - 12);
    ctx.fillRect(Math.round(tx - 1.5), Math.round(ty - 1.5), 3, 3);
  }

  ctx.strokeStyle = pal.brightYellow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ch.angle * 0.25) * (r - 20), cy + Math.sin(ch.angle * 0.25) * (r - 20));
  ctx.stroke();

  ctx.strokeStyle = pal.brightRed;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ch.angle) * (r - 12), cy + Math.sin(ch.angle) * (r - 12));
  ctx.stroke();

  ctx.fillStyle = pal.isLight ? pal.fg : pal.brightFg;
  ctx.fillRect(cx - 2, cy - 2, 4, 4);
}

function drawParticlesAndPopups(ctx, state, pal) {
  for (var i = 0; i < state.particles.length; i++) {
    var pt = state.particles[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.fillStyle = paletteByKey(pal, pt.colorKey);
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = "bold 8px monospace";
  ctx.textAlign = "center";
  for (var j = 0; j < state.popups.length; j++) {
    var pop = state.popups[j];
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
    ctx.fillStyle = pal.isLight ? pal.bg : pal.darkerBg;
    ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
    ctx.fillStyle = paletteByKey(pal, pop.colorKey);
    ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawHud(ctx, state, pal, viewW) {
  ctx.fillStyle = pal.darkerBg;
  ctx.globalAlpha = pal.isLight ? 0.88 : 0.74;
  ctx.fillRect(0, 0, viewW, 24);
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, 23, viewW, 1);
  ctx.globalAlpha = 1;

  // Mini Omarchy emblem + Stage code
  Sprites.drawSprite(ctx, Sprites.OMARCHY_EMBLEM, 8, 5, 1, pal, false);
  ctx.font = "bold 9px monospace";
  ctx.fillStyle = pal.accent;
  ctx.fillText(state.level.code, 30, 15);

  // Letter-by-letter "OMARCHY" tracker
  var word = ["o", "m", "a", "r", "c", "h", "y"];
  ctx.font = "bold 9px monospace";
  for (var i = 0; i < word.length; i++) {
    var ch = word[i];
    ctx.fillStyle = state.litLetters[ch] ? pal.brightGreen : pal.muted;
    ctx.fillText(ch.toUpperCase(), 54 + i * 10, 15);
  }

  // Center stats
  var centerX = Math.round(viewW * 0.54);
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = pal.brightRed;
  ctx.fillText("BUGS: " + state.bugsSquashed, centerX - 42, 15);
  ctx.fillStyle = pal.brightGreen;
  ctx.fillText("PKGS: " + state.pkgsCollected + "/" + state.totalPkgs, centerX + 42, 15);

  // Right: Speedrun timer
  ctx.textAlign = "right";
  ctx.fillStyle = state.phase === "victory" ? pal.brightGreen : pal.brightYellow;
  ctx.fillText("INSTALL " + formatClock(state.runTime), viewW - 10, 15);
  ctx.textAlign = "left";
}

function drawBossHealthBar(ctx, state, pal, viewW) {
  var b = state.level.boss;
  var bw = 160;
  var bx = Math.round((viewW - bw) * 0.5);
  var by = 32;

  ctx.fillStyle = pal.darkerBg;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(bx - 4, by - 4, bw + 8, 22);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.red;
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - 3.5, by - 3.5, bw + 7, 21);

  ctx.font = "bold 7px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = pal.brightRed;
  ctx.fillText("BOSS: " + b.name + "  (STOMP TOP!)", bx + bw * 0.5, by + 5);

  var segW = Math.floor((bw - 8) / b.maxHp);
  for (var i = 0; i < b.maxHp; i++) {
    ctx.fillStyle = i < b.hp ? pal.brightRed : pal.muted;
    ctx.fillRect(bx + 2 + i * (segW + 2), by + 9, segW, 5);
  }
  ctx.textAlign = "left";
}

function drawPlayHintBar(ctx, pal, viewW) {
  ctx.fillStyle = pal.darkerBg;
  ctx.globalAlpha = pal.isLight ? 0.82 : 0.72;
  ctx.fillRect(0, Level.WORLD_HEIGHT - 14, viewW, 14);
  ctx.globalAlpha = 1;
  ctx.font = "bold 7px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = pal.fg;
  ctx.fillText("[A/D] MOVE   [SPACE] JUMP / 2x JUMP   [SHIFT] DASH   [1-4] STAGE   [R] RESET   [TAB] AUTO-AI   [ESC] QUIT", viewW * 0.5, Level.WORLD_HEIGHT - 4);
  ctx.textAlign = "left";
}

function drawVictoryBanner(ctx, state, pal, viewW) {
  var bw = 264;
  var bh = 62;
  var bx = Math.round((viewW - bw) * 0.5);
  var by = 52;

  ctx.fillStyle = pal.darkerBg;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(bx, by, bw, bh);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.green;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

  ctx.textAlign = "center";
  ctx.font = "bold 12px monospace";
  ctx.fillStyle = pal.brightGreen;
  var headline = state.stageIndex === Level.STAGE_COUNT - 1 ? "OMARCHY FULLY INSTALLED!" : (state.level.code + " " + state.level.name + " CLEAR!");
  ctx.fillText(headline, bx + bw * 0.5, by + 20);

  ctx.font = "bold 9px monospace";
  ctx.fillStyle = pal.brightFg;
  ctx.fillText(
    "TIME " + formatClock(state.runTime) + "  •  BUGS " + state.bugsSquashed + "  •  PKGS " + state.pkgsCollected,
    bx + bw * 0.5,
    by + 37
  );

  var best = state.bestTimes[state.level.code] || state.runTime;
  ctx.font = "8px monospace";
  ctx.fillStyle = pal.accent;
  ctx.fillText("BEST: " + formatClock(best) + "  •  NEXT STAGE LOADING...", bx + bw * 0.5, by + 51);
  ctx.textAlign = "left";
}
