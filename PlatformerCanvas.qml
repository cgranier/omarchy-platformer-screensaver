import QtQuick
import QtQuick.Window
import "engine/game.js" as Game

Item {
  id: root
  clip: true

  property var themePalette: ({
    isLight: false,
    bg: "#1a1b26",
    darkBg: "#13141c",
    darkerBg: "#0e0e14",
    lightBg: "#24283b",
    selection: "#292e42",
    muted: "#414868",
    fg: "#a9b1d6",
    darkFg: "#565f89",
    brightFg: "#c0caf5",
    accent: "#7aa2f7",
    red: "#f7768e",
    brightRed: "#ff7a93",
    yellow: "#e0af68",
    brightYellow: "#ff9e64",
    orange: "#eb927b",
    green: "#9ece6a",
    brightGreen: "#b9f27c",
    cyan: "#449dab",
    brightCyan: "#0db9d7",
    blue: "#7aa2f7",
    magenta: "#ad8ee6",
    brightMagenta: "#bb9af7"
  })

  property int paletteRevision: 0
  property string themeName: ""
  property bool manualMode: false
  property int initialStage: 0
  property bool randomMode: false
  property int initialSeed: 0
  property var savedScores: ({})

  signal recordUpdated(string scoresJson)

  property var gameState: null

  // Render the pixel-art world into a crisp 2x native buffer (~584px physical tall)
  // and upscale to full screen on the GPU with nearest-neighbor filtering (smooth: false).
  // Cuts CPU Canvas rasterization by 7x-14x on HiDPI/4K displays so the GUI thread
  // stays locked at 60fps with zero keyboard/Esc input lag.
  readonly property real dpr: (root.Window.window && root.Window.window.devicePixelRatio > 0)
    ? root.Window.window.devicePixelRatio : 1.0
  readonly property real canvasLogicalH: (root.height > 0)
    ? Math.max(1, Math.min(root.height, Math.round(584 / dpr)))
    : 292
  readonly property real canvasLogicalW: (root.width > 0 && root.height > 0)
    ? Math.max(1, Math.round(canvasLogicalH * (root.width / root.height)))
    : 520

  function requestPaint() {
    canvas.requestPaint()
  }

  function setInput(name, active) {
    if (!gameState) return
    Game.setInput(gameState, name, active)
  }

  function clearInputs() {
    if (!gameState) return
    Game.setInput(gameState, "left", false)
    Game.setInput(gameState, "right", false)
    Game.setInput(gameState, "jump", false)
  }

  function jumpToStage(idx) {
    if (!gameState) return
    Game.jumpToStage(gameState, idx)
    canvas.requestPaint()
  }

  function nextStage() {
    if (!gameState) return
    if (gameState.stageIndex < 0) Game.generateRandomStage(gameState)
    else Game.jumpToStage(gameState, gameState.stageIndex + 1)
    canvas.requestPaint()
  }

  function generateRandom(seed) {
    if (!gameState) return
    Game.generateRandomStage(gameState, seed)
    canvas.requestPaint()
  }

  function restartStage() {
    if (!gameState) return
    Game.restartStage(gameState)
    canvas.requestPaint()
  }

  function toggleManualMode() {
    if (!gameState) return
    Game.toggleManualMode(gameState)
    canvas.requestPaint()
  }

  function triggerDropIn() {
    if (!gameState) return
    Game.triggerDropIn(gameState)
    canvas.requestPaint()
  }

  function setThemeName(name, announce) {
    if (!gameState) return
    Game.setThemeName(gameState, name, !!announce)
    canvas.requestPaint()
  }

  function applySavedScores(obj) {
    if (!gameState || !obj) return
    Game.loadSavedScores(gameState, obj)
  }

  Component.onCompleted: {
    gameState = Game.createGame(manualMode, initialStage, randomMode, initialSeed)
    if (savedScores) Game.loadSavedScores(gameState, savedScores)
    if (themeName) Game.setThemeName(gameState, themeName, false)
    canvas.requestPaint()
  }

  onPaletteRevisionChanged: canvas.requestPaint()
  onThemeNameChanged: if (gameState && themeName) Game.setThemeName(gameState, themeName, true)
  onSavedScoresChanged: applySavedScores(savedScores)

  Canvas {
    id: canvas
    width: root.canvasLogicalW
    height: root.canvasLogicalH
    smooth: false
    antialiasing: false
    renderStrategy: Canvas.Cooperative

    transform: Scale {
      origin.x: 0
      origin.y: 0
      xScale: canvas.width > 0 ? root.width / canvas.width : 1
      yScale: canvas.height > 0 ? root.height / canvas.height : 1
    }

    onPaint: {
      if (!root.gameState) return
      var ctx = getContext("2d")
      Game.renderGame(ctx, width, height, root.gameState, root.themePalette)
    }
  }

  FrameAnimation {
    running: root.visible && root.width > 0 && root.height > 0
    onTriggered: {
      if (!root.gameState) return
      Game.stepGame(root.gameState, frameTime > 0 ? frameTime : (1 / 60))
      if (root.gameState.sfxQueue && root.gameState.sfxQueue.length > 0) {
        root.gameState.sfxQueue.length = 0
      }
      if (root.gameState.newRecordEvent) {
        root.gameState.newRecordEvent = null
        root.recordUpdated(JSON.stringify(root.gameState.bestTimes))
      }
      canvas.requestPaint()
    }
  }
}
