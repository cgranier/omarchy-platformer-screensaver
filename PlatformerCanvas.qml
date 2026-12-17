import QtQuick
import "engine/game.js" as Game

Canvas {
  id: canvas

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

  renderStrategy: Canvas.Cooperative

  function setInput(name, active) {
    if (!gameState) return
    Game.setInput(gameState, name, active)
  }

  function jumpToStage(idx) {
    if (!gameState) return
    Game.jumpToStage(gameState, idx)
    requestPaint()
  }

  function nextStage() {
    if (!gameState) return
    if (gameState.stageIndex < 0) Game.generateRandomStage(gameState)
    else Game.jumpToStage(gameState, gameState.stageIndex + 1)
    requestPaint()
  }

  function generateRandom(seed) {
    if (!gameState) return
    Game.generateRandomStage(gameState, seed)
    requestPaint()
  }

  function restartStage() {
    if (!gameState) return
    Game.restartStage(gameState)
    requestPaint()
  }

  function toggleManualMode() {
    if (!gameState) return
    Game.toggleManualMode(gameState)
    requestPaint()
  }

  function triggerDropIn() {
    if (!gameState) return
    Game.triggerDropIn(gameState)
    requestPaint()
  }

  function setThemeName(name, announce) {
    if (!gameState) return
    Game.setThemeName(gameState, name, !!announce)
    requestPaint()
  }

  function applySavedScores(obj) {
    if (!gameState || !obj) return
    Game.loadSavedScores(gameState, obj)
  }

  Component.onCompleted: {
    gameState = Game.createGame(manualMode, initialStage, randomMode, initialSeed)
    if (savedScores) Game.loadSavedScores(gameState, savedScores)
    if (themeName) Game.setThemeName(gameState, themeName, false)
    requestPaint()
  }

  onPaletteRevisionChanged: requestPaint()
  onThemeNameChanged: if (gameState && themeName) Game.setThemeName(gameState, themeName, true)
  onSavedScoresChanged: applySavedScores(savedScores)

  FrameAnimation {
    running: canvas.visible && canvas.width > 0 && canvas.height > 0
    onTriggered: {
      if (!canvas.gameState) return
      Game.stepGame(canvas.gameState, frameTime > 0 ? frameTime : (1 / 60))
      if (canvas.gameState.sfxQueue && canvas.gameState.sfxQueue.length > 0) {
        canvas.gameState.sfxQueue.length = 0
      }
      if (canvas.gameState.newRecordEvent) {
        canvas.gameState.newRecordEvent = null
        canvas.recordUpdated(JSON.stringify(canvas.gameState.bestTimes))
      }
      canvas.requestPaint()
    }
  }

  onPaint: {
    if (!gameState) return
    var ctx = getContext("2d")
    Game.renderGame(ctx, width, height, gameState, themePalette)
  }
}
