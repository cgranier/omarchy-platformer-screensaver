.pragma library

// 4-Stage Omarchy Platformer Level Suite!
//   Stage 1 (0): 1-1 OMARCHY SKYLINE   — O-Maze Shrine & classic "omarchy" rooftops
//   Stage 2 (1): 1-2 O-MAZE CITADEL    — Giant O-Maze towers, moving platforms, slimes & clock pendulums
//   Stage 3 (2): 1-3 HYPER-COMPILE     — High-altitude floating "omarchy" sky-islands, speed pads, sawblades & swoopers
//   Stage 4 (3): 1-4 BEAT THE CLOCK    — Clockwork gauntlet & CHRONO-BEETLE Boss Arena!

var GROUND_Y = 256;
var WORLD_HEIGHT = 292;
var STAGE_COUNT = 4;

function block(x, y, w, h, letter, walkable) {
  return {
    x: x,
    y: y,
    w: w,
    h: h,
    letter: letter,
    walkable: walkable !== false
  };
}

function makeOMazeTower(blocks, mx, my, tag) {
  blocks.push(block(mx, my, 104, 14, tag, true));
  blocks.push(block(mx, my + 14, 14, 90, tag, false));
  blocks.push(block(mx + 90, my + 14, 14, 90, tag, false));
  blocks.push(block(mx + 22, my + 26, 42, 12, tag, true));
  blocks.push(block(mx + 70, my + 26, 12, 12, tag, true));
  blocks.push(block(mx + 22, my + 38, 12, 46, tag, false));
  blocks.push(block(mx + 70, my + 38, 12, 46, tag, false));
  blocks.push(block(mx + 14, my + 56, 20, 10, tag, true));
  blocks.push(block(mx + 22, my + 76, 60, 12, tag, true));
}

function addOmarchyWordmark(blocks, letters, baseX, topY, spacing, includeBottom) {
  var x = baseX;
  var h = includeBottom ? 96 : 64;
  var botY = topY + h - 16;

  // o
  letters.push({ ch: "O", x: x, w: 100 });
  blocks.push(block(x + 12, topY, 76, 16, "o", true));
  blocks.push(block(x, topY + 16, 22, h - 32, "o", false));
  blocks.push(block(x + 78, topY + 16, 22, h - 32, "o", false));
  blocks.push(block(x + 12, botY, 76, 16, "o", true));
  x += 100 + spacing;

  // m
  letters.push({ ch: "M", x: x, w: 148 });
  blocks.push(block(x + 54, topY - 30, 40, 12, "m", true));
  blocks.push(block(x + 12, topY, 124, 16, "m", true));
  blocks.push(block(x, topY + 16, 22, h - 16, "m", false));
  blocks.push(block(x + 63, topY + 16, 22, h - 16, "m", false));
  blocks.push(block(x + 126, topY + 16, 22, h - 16, "m", false));
  x += 148 + spacing;

  // a
  letters.push({ ch: "A", x: x, w: 100 });
  blocks.push(block(x + 12, topY, 76, 16, "a", true));
  blocks.push(block(x, topY + 16, 22, h - 16, "a", false));
  blocks.push(block(x + 78, topY + 16, 22, h - 16, "a", false));
  blocks.push(block(x + 12, topY + Math.round(h * 0.48), 76, 14, "a", true));
  x += 100 + spacing;

  // r
  letters.push({ ch: "R", x: x, w: 100 });
  blocks.push(block(x + 12, topY, 76, 16, "r", true));
  blocks.push(block(x, topY + 16, 22, h - 16, "r", false));
  blocks.push(block(x + 78, topY + 16, 22, Math.round(h * 0.32), "r", false));
  blocks.push(block(x + 12, topY + Math.round(h * 0.48), 76, 14, "r", true));
  blocks.push(block(x + 76, topY + Math.round(h * 0.62), 24, h - Math.round(h * 0.62), "r", false));
  x += 100 + spacing;

  // c
  letters.push({ ch: "C", x: x, w: 96 });
  blocks.push(block(x + 12, topY, 80, 16, "c", true));
  blocks.push(block(x, topY + 16, 22, h - 32, "c", false));
  blocks.push(block(x + 12, botY, 80, 16, "c", true));
  x += 96 + spacing;

  // h
  letters.push({ ch: "H", x: x, w: 104 });
  blocks.push(block(x, topY - 26, 24, h + 26, "h", true));
  blocks.push(block(x + 80, topY, 24, h, "h", true));
  blocks.push(block(x + 24, topY + Math.round(h * 0.4), 56, 16, "h", true));
  x += 104 + spacing;

  // y
  letters.push({ ch: "Y", x: x, w: 104 });
  blocks.push(block(x, topY, 24, Math.round(h * 0.5), "y", true));
  blocks.push(block(x + 80, topY, 24, h - 16, "y", true));
  blocks.push(block(x + 12, topY + Math.round(h * 0.46), 80, 14, "y", true));
  blocks.push(block(x + 14, botY, 80, 16, "y", true));
  return x + 104;
}

function buildPlatformsFromBlocks(blocks, worldWidth) {
  var platforms = [
    { x: 0, y: GROUND_Y, w: worldWidth, h: 36, solid: true, letter: "ground" }
  ];
  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];
    if (b.walkable) {
      platforms.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        solid: false,
        letter: b.letter
      });
    }
  }
  return platforms;
}

// =============================================================================
// STAGE ROUTER
// =============================================================================
function buildStage(stageIndex, runIndex) {
  var s = ((stageIndex % STAGE_COUNT) + STAGE_COUNT) % STAGE_COUNT;
  if (s === 0) return buildStage1Skyline(runIndex);
  if (s === 1) return buildStage2Citadel(runIndex);
  if (s === 2) return buildStage3SkyIslands(runIndex);
  return buildStage4BeatTheClock(runIndex);
}

// =============================================================================
// STAGE 1 — 1-1 OMARCHY SKYLINE (Classic Wordmark Rooftops)
// =============================================================================
function buildStage1Skyline(runIndex) {
  var worldWidth = 1360;
  var finishX = 1252;
  var blocks = [];
  var letters = [];
  var springs = [];
  var boostPads = [];
  var movers = [];
  var pendulums = [];
  var gems = [];
  var enemies = [];

  makeOMazeTower(blocks, 32, 152, "logo");
  springs.push({ x: 146, y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });

  addOmarchyWordmark(blocks, letters, 184, 160, 36, true);
  springs.push({ x: 750, y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });
  springs.push({ x: 954, y: 198 - 10, w: 20, h: 10, cooldown: 0 });
  boostPads.push({ x: 344, y: 160 - 8, w: 24, h: 8, cooldown: 0 });

  blocks.push(block(1198, 228, 118, 28, "finish", true));

  var gemCoords = [
    [66, 134], [94, 134],
    [214, 140], [234, 136], [254, 140],
    [354, 140], [394, 110], [434, 140],
    [486, 136], [536, 140], [568, 140],
    [622, 136], [676, 140], [708, 140],
    [806, 140], [838, 140], [894, 136],
    [924, 114], [964, 174], [1004, 140],
    [1064, 140], [1104, 184], [1142, 140], [1184, 152]
  ];
  for (var g = 0; g < gemCoords.length; g++) {
    gems.push({ x: gemCoords[g][0], y: gemCoords[g][1], collected: false, bobPhase: g * 0.55 });
  }

  var shift = (runIndex % 3) * 6;
  enemies.push(makeBug(212 + shift, 160, 198, 270, 36));
  enemies.push(makeBug(360, 160, 336, 452, 44));
  enemies.push(makeBug(534, 160, 518, 590, 38));
  enemies.push(makeBug(806 + shift, 160, 796, 868, 42));
  enemies.push(makeSlime(390, GROUND_Y, 300, 495, 34));
  enemies.push(makeBug(666, 206, 656, 724, 34));
  enemies.push(makeBug(1072, 204, 1068, 1140, 40));

  enemies.push(makeGlitchBug(302, 144, 14, 2.6, 0.0));
  enemies.push(makeGlitchBug(622, 142, 16, 2.9, 1.4));
  enemies.push(makeGlitchBug(894, 144, 15, 2.7, 2.6));
  enemies.push(makeGlitchBug(1034, 146, 14, 3.1, 0.8));

  enemies.push(makeClock(415, 160, 340, 450, 52, true));
  enemies.push(makeClock(696, 160, 656, 724, 46, false));
  enemies.push(makeClock(996, 160, 992, 1014, 24, true));
  enemies.push(makeClock(1110, 240, 1068, 1144, 54, true));

  var waypoints = [
    { x: 154, y: GROUND_Y, action: "spring" },
    { x: 280, y: 160, action: "jump" },
    { x: 374, y: 160, action: "jump" },
    { x: 452, y: 160, action: "jump" },
    { x: 588, y: 160, action: "jump" },
    { x: 724, y: 160, action: "jump" },
    { x: 864, y: 160, action: "jump" },
    { x: 960, y: 198, action: "spring" },
    { x: 1004, y: 160, action: "jump" },
    { x: 1068, y: 160, action: "jump" },
    { x: 1146, y: 160, action: "jump" },
    { x: finishX, y: 228 }
  ];

  return {
    stageIndex: 0,
    code: "1-1",
    name: "OMARCHY SKYLINE",
    backdropStyle: "skyline",
    worldWidth: worldWidth,
    finishX: finishX,
    spawnX: 72,
    spawnY: 152 - 24,
    hasChaser: true,
    chaserSpeed: 78,
    hasBoss: false,
    boss: null,
    blocks: blocks,
    letters: letters,
    platforms: buildPlatformsFromBlocks(blocks, worldWidth),
    springs: springs,
    boostPads: boostPads,
    movers: movers,
    pendulums: pendulums,
    gems: gems,
    enemies: enemies,
    waypoints: waypoints
  };
}

// =============================================================================
// STAGE 2 — 1-2 O-MAZE CITADEL (Multi-Tower O-Mazes, Moving Lifts, Slimes & Pendulums)
// =============================================================================
function buildStage2Citadel(runIndex) {
  var worldWidth = 1480;
  var finishX = 1368;
  var blocks = [];
  var letters = [];
  var springs = [];
  var boostPads = [];
  var movers = [];
  var pendulums = [];
  var gems = [];
  var enemies = [];

  // Tower 1: Start O-Maze ("O")
  makeOMazeTower(blocks, 36, 152, "o");
  letters.push({ ch: "O", x: 36, w: 104 });

  // Moving lift between Tower 1 & Letter-Bridge M-A
  movers.push(makeMover(168, 178, 56, 12, 160, 236, 44, 0, "m"));

  // Bridge "M" & "A" Citadel decks
  letters.push({ ch: "M", x: 294, w: 116 });
  blocks.push(block(294, 158, 116, 16, "m", true));
  blocks.push(block(294, 174, 20, 82, "m", false));
  blocks.push(block(342, 174, 20, 82, "m", false));
  blocks.push(block(390, 174, 20, 82, "m", false));
  boostPads.push({ x: 318, y: 158 - 8, w: 24, h: 8, cooldown: 0 });

  letters.push({ ch: "A", x: 448, w: 100 });
  blocks.push(block(448, 144, 100, 16, "a", true));
  blocks.push(block(448, 160, 20, 96, "a", false));
  blocks.push(block(528, 160, 20, 96, "a", false));
  blocks.push(block(458, 198, 80, 14, "a", true));

  // Tower 2: Grand Center O-Maze ("R")
  makeOMazeTower(blocks, 594, 134, "r");
  blocks.push(block(594, 238, 104, 18, "r", true));
  letters.push({ ch: "R", x: 594, w: 104 });
  springs.push({ x: 562, y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });

  // Moving lift over Slime pit to "C" & "H"
  movers.push(makeMover(734, 166, 62, 12, 720, 810, 48, 1.5, "c"));

  letters.push({ ch: "C", x: 874, w: 96 });
  blocks.push(block(874, 152, 96, 16, "c", true));
  blocks.push(block(874, 168, 20, 72, "c", false));
  blocks.push(block(884, 240, 86, 16, "c", true));

  letters.push({ ch: "H", x: 1004, w: 104 });
  blocks.push(block(1004, 126, 22, 130, "h", true));
  blocks.push(block(1086, 154, 22, 102, "h", true));
  blocks.push(block(1026, 194, 60, 14, "h", true));
  springs.push({ x: 1046, y: 194 - 10, w: 20, h: 10, cooldown: 0 });

  // Tower 3: Final Citadel O-Maze ("Y")
  makeOMazeTower(blocks, 1146, 152, "y");
  letters.push({ ch: "Y", x: 1146, w: 104 });

  // Finish podium
  blocks.push(block(1306, 228, 128, 28, "finish", true));

  // Clock-hand spinning pendulums! (Pure time dangers)
  pendulums.push(makePendulum(430, 184, 34, 2.3, 0.2));
  pendulums.push(makePendulum(846, 186, 36, -2.5, 1.4));
  pendulums.push(makePendulum(1126, 178, 32, 2.6, 2.5));

  // Enemies: Memory-Leak Slimes, Code Bugs, Alarm Clocks, Glitch Bugs
  enemies.push(makeSlime(330, 158, 300, 404, 38));
  enemies.push(makeSlime(472, 198, 460, 534, 34));
  enemies.push(makeSlime(630, 134, 600, 692, 40));
  enemies.push(makeSlime(756, GROUND_Y, 704, 864, 48));
  enemies.push(makeBug(476, 144, 454, 540, 42));
  enemies.push(makeBug(900, 152, 880, 964, 44));
  enemies.push(makeBug(1174, 152, 1152, 1244, 44));
  enemies.push(makeClock(218, GROUND_Y, 146, 286, 56, true));
  enemies.push(makeClock(920, 240, 888, 966, 48, false));
  enemies.push(makeGlitchBug(570, 126, 14, 2.8, 0.4));
  enemies.push(makeGlitchBug(986, 136, 16, 2.9, 1.8));
  enemies.push(makeGlitchBug(1276, 150, 15, 2.6, 0.9));

  var gemCoords = [
    [76, 130], [108, 130], [202, 152], [238, 152],
    [340, 136], [376, 136], [486, 122], [516, 122],
    [624, 112], [656, 112], [770, 140], [804, 140],
    [906, 130], [938, 130], [1014, 106], [1056, 168],
    [1096, 132], [1182, 130], [1216, 130], [1274, 174]
  ];
  for (var g = 0; g < gemCoords.length; g++) {
    gems.push({ x: gemCoords[g][0], y: gemCoords[g][1], collected: false, bobPhase: g * 0.5 });
  }

  var waypoints = [
    { x: 132, y: 152, action: "jump" },
    { x: 256, y: 178, action: "jump" },
    { x: 404, y: 158, action: "jump" },
    { x: 540, y: 144, action: "jump" },
    { x: 690, y: 134, action: "jump" },
    { x: 830, y: 166, action: "jump" },
    { x: 964, y: 152, action: "jump" },
    { x: 1054, y: 194, action: "spring" },
    { x: 1102, y: 154, action: "jump" },
    { x: 1244, y: 152, action: "jump" },
    { x: finishX, y: 228 }
  ];

  return {
    stageIndex: 1,
    code: "1-2",
    name: "O-MAZE CITADEL",
    backdropStyle: "citadel",
    worldWidth: worldWidth,
    finishX: finishX,
    spawnX: 66,
    spawnY: 152 - 24,
    hasChaser: true,
    chaserSpeed: 84,
    hasBoss: false,
    boss: null,
    blocks: blocks,
    letters: letters,
    platforms: buildPlatformsFromBlocks(blocks, worldWidth),
    springs: springs,
    boostPads: boostPads,
    movers: movers,
    pendulums: pendulums,
    gems: gems,
    enemies: enemies,
    waypoints: waypoints
  };
}

// =============================================================================
// STAGE 3 — 1-3 HYPER-COMPILE RUSH (Floating Sky-Islands, Speed Pads, Sawblades & Swoopers)
// =============================================================================
function buildStage3SkyIslands(runIndex) {
  var worldWidth = 1520;
  var finishX = 1412;
  var blocks = [];
  var letters = [];
  var springs = [];
  var boostPads = [];
  var movers = [];
  var pendulums = [];
  var gems = [];
  var enemies = [];

  // Launch deck + O-Maze emblem floating in the sky
  blocks.push(block(26, 178, 108, 18, "logo", true));
  boostPads.push({ x: 88, y: 178 - 8, w: 24, h: 8, cooldown: 0 });

  // Floating sky-island "o m a r c h y" letters elevated high above the ground!
  addOmarchyWordmark(blocks, letters, 176, 134, 48, false);

  // Moving sky-lifts & safety springs along the lower deck
  movers.push(makeMover(474, 152, 50, 10, 464, 520, 42, 0.4, "a"));
  movers.push(makeMover(896, 146, 52, 10, 886, 946, 46, 1.9, "h"));

  // Safety recovery springs along the bottom deck so nobody ever gets stranded
  var springXs = [148, 300, 492, 640, 792, 944, 1100, 1280];
  for (var s = 0; s < springXs.length; s++) {
    springs.push({ x: springXs[s], y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });
  }

  // Turbo speed chevron pads atop letters for blazing compile speed!
  boostPads.push({ x: 214, y: 134 - 8, w: 24, h: 8, cooldown: 0 });
  boostPads.push({ x: 548, y: 134 - 8, w: 24, h: 8, cooldown: 0 });
  boostPads.push({ x: 846, y: 134 - 8, w: 24, h: 8, cooldown: 0 });
  boostPads.push({ x: 1170, y: 134 - 8, w: 24, h: 8, cooldown: 0 });

  // Finish sky-podium
  blocks.push(block(1348, 174, 134, 22, "finish", true));
  blocks.push(block(1366, 196, 98, 60, "finish", false));

  // Kernel-Panic Sawblades racing on glowing tracks!
  enemies.push(makeSawblade(344, 134, 336, 462, 74));
  enemies.push(makeSawblade(696, 134, 686, 774, 70));
  enemies.push(makeSawblade(1018, 160, 1004, 1084, 68));
  enemies.push(makeSawblade(440, GROUND_Y, 330, 610, 92));

  // Dive-bombing Stopwatch Swoopers!
  enemies.push(makeSwooper(306, 72));
  enemies.push(makeSwooper(652, 70));
  enemies.push(makeSwooper(962, 68));
  enemies.push(makeSwooper(1284, 74));

  // Additional bugs & bouncing clocks
  enemies.push(makeBug(236, 134, 192, 268, 40));
  enemies.push(makeBug(578, 134, 540, 626, 46));
  enemies.push(makeSlime(868, 134, 836, 916, 40));
  enemies.push(makeClock(1194, 162, 1152, 1230, 52, true));
  enemies.push(makeGlitchBug(796, 114, 15, 3.1, 0.7));

  var gemCoords = [
    [66, 154], [150, 120],
    [206, 112], [244, 112], [302, 104],
    [380, 86], [412, 86], [492, 118],
    [560, 112], [596, 112], [650, 106],
    [712, 112], [748, 112], [800, 108],
    [860, 112], [898, 112], [954, 110],
    [1004, 86], [1086, 110], [1166, 112],
    [1218, 112], [1292, 128], [1334, 140]
  ];
  for (var g = 0; g < gemCoords.length; g++) {
    gems.push({ x: gemCoords[g][0], y: gemCoords[g][1], collected: false, bobPhase: g * 0.45 });
  }

  var waypoints = [
    { x: 126, y: 178, action: "jump" },
    { x: 268, y: 134, action: "jump" },
    { x: 462, y: 134, action: "jump" },
    { x: 622, y: 134, action: "jump" },
    { x: 774, y: 134, action: "jump" },
    { x: 916, y: 134, action: "jump" },
    { x: 1086, y: 134, action: "jump" },
    { x: 1236, y: 134, action: "jump" },
    { x: finishX, y: 174 }
  ];

  return {
    stageIndex: 2,
    code: "1-3",
    name: "HYPER-COMPILE RUSH",
    backdropStyle: "skyislands",
    worldWidth: worldWidth,
    finishX: finishX,
    spawnX: 48,
    spawnY: 178 - 24,
    hasChaser: true,
    chaserSpeed: 94,
    hasBoss: false,
    boss: null,
    blocks: blocks,
    letters: letters,
    platforms: buildPlatformsFromBlocks(blocks, worldWidth),
    springs: springs,
    boostPads: boostPads,
    movers: movers,
    pendulums: pendulums,
    gems: gems,
    enemies: enemies,
    waypoints: waypoints
  };
}

// =============================================================================
// STAGE 4 — 1-4 BEAT THE CLOCK (Clockwork Gauntlet + CHRONO-BEETLE BOSS ARENA!)
// =============================================================================
function buildStage4BeatTheClock(runIndex) {
  var worldWidth = 1440;
  var finishX = 1352;
  var blocks = [];
  var letters = [];
  var springs = [];
  var boostPads = [];
  var movers = [];
  var pendulums = [];
  var gems = [];
  var enemies = [];

  // Compact high-speed O-M-A-R-C-H-Y stepping stones leading into the Boss Arena!
  var word = ["O", "M", "A", "R", "C", "H", "Y"];
  var sx = 128;
  for (var i = 0; i < word.length; i++) {
    var py = (i % 2 === 0) ? 174 : 150;
    letters.push({ ch: word[i], x: sx, w: 82 });
    blocks.push(block(sx, py, 82, 16, word[i].toLowerCase(), true));
    blocks.push(block(sx + 8, py + 16, 16, GROUND_Y - (py + 16), word[i].toLowerCase(), false));
    blocks.push(block(sx + 58, py + 16, 16, GROUND_Y - (py + 16), word[i].toLowerCase(), false));
    gems.push({ x: sx + 41, y: py - 22, collected: false, bobPhase: i * 0.6 });
    sx += 108;
  }

  // Starting O-Maze gate
  blocks.push(block(24, 194, 80, 62, "logo", true));
  boostPads.push({ x: 52, y: 194 - 8, w: 24, h: 8, cooldown: 0 });
  boostPads.push({ x: 582, y: 174 - 8, w: 24, h: 8, cooldown: 0 });

  // Gauntlet hazards before Boss Arena
  pendulums.push(makePendulum(332, 184, 34, 2.7, 0.3));
  pendulums.push(makePendulum(656, 180, 34, -2.8, 1.5));
  enemies.push(makeSawblade(244, 150, 236, 316, 66));
  enemies.push(makeBug(460, 150, 454, 532, 46));
  enemies.push(makeClock(680, 150, 668, 748, 52, true));
  enemies.push(makeSwooper(546, 74));

  // Boss Arena (x = 900 .. 1280) with two elevated stomp perches & bounce springs!
  blocks.push(block(926, 188, 78, 14, "arena", true));
  blocks.push(block(1152, 188, 78, 14, "arena", true));
  springs.push({ x: 902, y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });
  springs.push({ x: 1236, y: GROUND_Y - 10, w: 20, h: 10, cooldown: 0 });
  gems.push({ x: 965, y: 164, collected: false, bobPhase: 0.2 });
  gems.push({ x: 1078, y: 138, collected: false, bobPhase: 1.0 });
  gems.push({ x: 1191, y: 164, collected: false, bobPhase: 1.8 });

  // Final Golden Install Flag Podium (unlocked when Chrono-Beetle is defeated!)
  blocks.push(block(1296, 224, 120, 32, "finish", true));

  var boss = {
    name: "CHRONO-BEETLE",
    x: 1084,
    y: GROUND_Y - 32,
    w: 44,
    h: 32,
    vx: -72,
    vy: 0,
    minX: 912,
    maxX: 1268,
    hp: 3,
    maxHp: 3,
    alive: true,
    hurtTimer: 0,
    hopTimer: 1.4,
    spawnTimer: 2.6,
    anim: 0,
    arenaStartX: 896
  };

  var waypoints = [
    { x: 96, y: 194, action: "jump" },
    { x: 202, y: 174, action: "jump" },
    { x: 310, y: 150, action: "jump" },
    { x: 418, y: 174, action: "jump" },
    { x: 526, y: 150, action: "jump" },
    { x: 634, y: 174, action: "jump" },
    { x: 742, y: 150, action: "jump" },
    { x: 850, y: 174, action: "jump" },
    { x: finishX, y: 224 }
  ];

  return {
    stageIndex: 3,
    code: "1-4",
    name: "BEAT THE CLOCK",
    backdropStyle: "clockwork",
    worldWidth: worldWidth,
    finishX: finishX,
    spawnX: 44,
    spawnY: 194 - 24,
    hasChaser: true,
    chaserSpeed: 88,
    hasBoss: true,
    boss: boss,
    blocks: blocks,
    letters: letters,
    platforms: buildPlatformsFromBlocks(blocks, worldWidth),
    springs: springs,
    boostPads: boostPads,
    movers: movers,
    pendulums: pendulums,
    gems: gems,
    enemies: enemies,
    waypoints: waypoints
  };
}

// =============================================================================
// ENTITY FACTORIES
// =============================================================================
function makeBug(x, groundY, minX, maxX, speed) {
  return {
    kind: "bug",
    x: x, y: groundY - 18, w: 24, h: 18,
    vx: speed, vy: 0, minX: minX, maxX: maxX, speed: speed,
    alive: true, anim: Math.random() * 6
  };
}

function makeGlitchBug(x, baseY, amp, freq, phase) {
  return {
    kind: "glitch",
    x: x, baseX: x, y: baseY, baseY: baseY, w: 24, h: 18,
    amp: amp, freq: freq, phase: phase,
    alive: true, anim: phase
  };
}

function makeClock(x, groundY, minX, maxX, speed, bouncy) {
  return {
    kind: "clock",
    x: x, y: groundY - 24, groundY: groundY, w: 24, h: 24,
    vx: -speed, vy: 0, minX: minX, maxX: maxX, speed: speed,
    bouncy: bouncy, bounceTimer: 0.4 + Math.random() * 0.9,
    alive: true, anim: Math.random() * 6
  };
}

function makeSlime(x, groundY, minX, maxX, speed) {
  return {
    kind: "slime",
    x: x, y: groundY - 18, groundY: groundY, w: 24, h: 18,
    vx: speed, vy: 0, minX: minX, maxX: maxX, speed: speed,
    hopTimer: 0.5 + Math.random() * 0.8,
    alive: true, anim: Math.random() * 6
  };
}

function makeSawblade(x, railY, minX, maxX, speed) {
  return {
    kind: "saw",
    x: x, y: railY - 14, railY: railY, w: 24, h: 24,
    vx: speed, minX: minX, maxX: maxX, speed: speed,
    alive: true, anim: Math.random() * 6
  };
}

function makeSwooper(x, baseY) {
  return {
    kind: "swooper",
    x: x, baseX: x, y: baseY, baseY: baseY, w: 28, h: 20,
    state: "hover", // "hover" | "dive" | "recover"
    vx: 0, vy: 0,
    alive: true, anim: Math.random() * 6
  };
}

function makeMover(x, y, w, h, minX, maxX, speed, phase, letter) {
  return {
    x: x, y: y, w: w, h: h,
    prevX: x,
    minX: minX, maxX: maxX, speed: speed,
    dir: (phase > 1) ? -1 : 1,
    letter: letter
  };
}

function makePendulum(cx, cy, length, angularSpeed, startAngle) {
  return {
    cx: cx, cy: cy,
    length: length,
    angularSpeed: angularSpeed,
    angle: startAngle,
    orbs: 3
  };
}
