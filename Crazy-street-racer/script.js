
"use strict";

// ========================================
// CRAZY STREET RACER
// GAME HUB BY HUSSAIN
// ========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const speedText = document.getElementById("speed");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");

const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseIndicator = document.getElementById("pauseIndicator");

const W = 420;
const H = 700;

canvas.width = W;
canvas.height = H;

let gameState = "menu";
let score = 0;
let best = Number(localStorage.getItem("csr_best") || 0);

let speed = 5;
let roadOffset = 0;
let spawnTimer = 0;
let lastTime = 0;
let animationId = 0;

let enemies = [];
let particles = [];

const input = {
  left: false,
  right: false
};

const player = {
  x: 187,
  y: 570,
  w: 46,
  h: 78,
  color: "#00eaff",
  moveSpeed: 6
};

const road = {
  left: 48,
  right: 372,
  width: 324
};

const laneCenters = [102, 210, 318];

bestText.textContent = best;

// ========================================
// DRAW ROAD
// ========================================

function drawRoad(dt) {

  ctx.fillStyle = "#17613a";
  ctx.fillRect(0, 0, W, H);

  // Grass decoration

  for (let i = 0; i < 25; i++) {
    const y = (i * 45 + roadOffset * 1.5) % H;

    ctx.fillStyle = "#237749";
    ctx.fillRect(5, y, 30, 12);
    ctx.fillRect(385, y, 30, 12);
  }

  // Main road

  ctx.fillStyle = "#292d35";
  ctx.fillRect(road.left, 0, road.width, H);

  // Road edges

  ctx.fillStyle = "#f5f5f5";
  ctx.fillRect(road.left, 0, 5, H);
  ctx.fillRect(road.right - 5, 0, 5, H);

  // Moving lane markings

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.setLineDash([35, 30]);
  ctx.lineDashOffset = -roadOffset;

  ctx.beginPath();
  ctx.moveTo(156, 0);
  ctx.lineTo(156, H);
  ctx.moveTo(264, 0);
  ctx.lineTo(264, H);
  ctx.stroke();

  ctx.setLineDash([]);

  roadOffset += speed * dt * 0.06;

  if (roadOffset > 65) {
    roadOffset = 0;
  }
}

// ========================================
// DRAW CAR
// ========================================

function drawCar(x, y, color, w = 46, h = 78) {

  ctx.save();
  ctx.translate(x, y);

  // Shadow

  ctx.fillStyle = "#0008";
  ctx.fillRect(5, 7, w, h);

  // Wheels

  ctx.fillStyle = "#101010";
  ctx.fillRect(-4, 14, 8, 20);
  ctx.fillRect(w - 4, 14, 8, 20);
  ctx.fillRect(-4, h - 33, 8, 20);
  ctx.fillRect(w - 4, h - 33, 8, 20);

  // Body

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 10);
  ctx.fill();

  // Front windshield

  ctx.fillStyle = "#182e45";
  ctx.beginPath();
  ctx.roundRect(7, 12, w - 14, 19, 5);
  ctx.fill();

  // Rear windshield

  ctx.fillStyle = "#182e45";
  ctx.beginPath();
  ctx.roundRect(7, 47, w - 14, 17, 5);
  ctx.fill();

  // Lights

  ctx.fillStyle = "#fff8a0";
  ctx.fillRect(5, 2, 9, 5);
  ctx.fillRect(w - 14, 2, 9, 5);

  ctx.fillStyle = "#ff3333";
  ctx.fillRect(5, h - 5, 9, 4);
  ctx.fillRect(w - 14, h - 5, 9, 4);

  ctx.restore();
}

// ========================================
// PLAYER MOVEMENT
// ========================================

function movePlayer(dt) {

  const step = player.moveSpeed * dt * 0.06;

  if (input.left) {
    player.x -= step;
  }

  if (input.right) {
    player.x += step;
  }

  // Stay inside road

  player.x = Math.max(
    road.left + 12,
    Math.min(road.right - player.w - 12, player.x)
  );
}

// ========================================
// SPAWN TRAFFIC
// ========================================

function spawnEnemy() {

  const colors = [
    "#ff3b3b",
    "#ffb52e",
    "#b65cff",
    "#ffffff",
    "#39d353"
  ];

  const lane = Math.floor(Math.random() * 3);

  const x = laneCenters[lane] - 23;

  enemies.push({
    x,
    y: -100,
    w: 46,
    h: 78,
    color: colors[
      Math.floor(Math.random() * colors.length)
    ],
    extraSpeed: Math.random() * 1.5
  });
}

// ========================================
// UPDATE TRAFFIC
// ========================================

function updateEnemies(dt) {

  spawnTimer += dt;

  const spawnDelay = Math.max(
    420,
    1150 - speed * 45
  );

  if (spawnTimer >= spawnDelay) {
    spawnEnemy();
    spawnTimer = 0;
  }

  enemies.forEach(enemy => {
    enemy.y += (speed + enemy.extraSpeed) * dt * 0.06;
  });

  enemies = enemies.filter(
    enemy => enemy.y < H + 100
  );

  enemies.forEach(enemy => {
    drawCar(
      enemy.x,
      enemy.y,
      enemy.color,
      enemy.w,
      enemy.h
    );
  });
}

// ========================================
// COLLISION DETECTION
// ========================================

function checkCollision(a, b) {

  const padding = 9;

  return (
    a.x + padding < b.x + b.w - padding &&
    a.x + a.w - padding > b.x + padding &&
    a.y + padding < b.y + b.h - padding &&
    a.y + a.h - padding > b.y + padding
  );
}

function detectCrash() {

  for (const enemy of enemies) {

    if (checkCollision(player, enemy)) {

      createCrashParticles(
        player.x + player.w / 2,
        player.y + player.h / 2
      );

      endGame();
      return;
    }
  }
}

// ========================================
// CRASH PARTICLES
// ========================================

function createCrashParticles(x, y) {

  for (let i = 0; i < 22; i++) {

    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 9,
      vy: (Math.random() - 0.5) * 9,
      life: 1,
      size: Math.random() * 6 + 2
    });
  }
}

function updateParticles(dt) {

  particles.forEach(p => {

    p.x += p.vx * dt * 0.06;
    p.y += p.vy * dt * 0.06;
    p.life -= dt * 0.0015;

    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = "#ffb52e";

    ctx.fillRect(
      p.x,
      p.y,
      p.size,
      p.size
    );
  });

  ctx.globalAlpha = 1;

  particles = particles.filter(
    p => p.life > 0
  );
}

// ========================================
// SCORE AND SPEED
// ========================================

function updateScore(dt) {

  score += dt * 0.01;

  speed = Math.min(
    15,
    5 + score / 180
  );

  scoreText.textContent = Math.floor(score);
  speedText.textContent = Math.floor(speed * 10);
}

// ========================================
// MAIN GAME LOOP
// ========================================

function gameLoop(timestamp) {

  if (gameState !== "playing") return;

  const dt = Math.min(
    timestamp - (lastTime || timestamp),
    40
  );

  lastTime = timestamp;

  ctx.clearRect(0, 0, W, H);

  drawRoad(dt);

  movePlayer(dt);

  updateEnemies(dt);

  drawCar(
    player.x,
    player.y,
    player.color,
    player.w,
    player.h
  );

  updateParticles(dt);

  detectCrash();

  if (gameState !== "playing") return;

  updateScore(dt);

  animationId = requestAnimationFrame(gameLoop);
}

// ========================================
// START GAME
// ========================================

function startGame() {

  if (gameState === "playing") return;

  score = 0;
  speed = 5;
  roadOffset = 0;
  spawnTimer = 0;

  enemies = [];
  particles = [];

  player.x = 187;

  scoreText.textContent = "0";
  speedText.textContent = "50";

  input.left = false;
  input.right = false;

  overlay.classList.add("hidden");
  pauseIndicator.hidden = true;

  pauseBtn.textContent = "Ⅱ PAUSE";

  gameState = "playing";
  lastTime = 0;

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

// ========================================
// END GAME
// ========================================

function endGame() {

  gameState = "over";

  cancelAnimationFrame(animationId);

  input.left = false;
  input.right = false;

  const finalScore = Math.floor(score);

  if (finalScore > best) {

    best = finalScore;

    localStorage.setItem(
      "csr_best",
      String(best)
    );

    bestText.textContent = best;
  }

  overlayTitle.textContent = "RACE OVER!";

  overlayText.textContent =
    "Your score: " + finalScore +
    " | Best: " + best;

  startBtn.textContent = "RACE AGAIN";

  overlay.classList.remove("hidden");
}

// ========================================
// PAUSE GAME
// ========================================

function togglePause() {

  if (gameState === "playing") {

    gameState = "paused";

    cancelAnimationFrame(animationId);

    input.left = false;
    input.right = false;

    pauseIndicator.hidden = false;
    pauseBtn.textContent = "▶ RESUME";

  } else if (gameState === "paused") {

    gameState = "playing";

    pauseIndicator.hidden = true;
    pauseBtn.textContent = "Ⅱ PAUSE";

    lastTime = 0;
    animationId = requestAnimationFrame(gameLoop);
  }
}

// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", event => {

  const key = event.key.toLowerCase();

  if (
    ["arrowleft", "arrowright", " "].includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "arrowleft" || key === "a") {
    input.left = true;
  }

  if (key === "arrowright" || key === "d") {
    input.right = true;
  }

  if (key === "escape" || key === "p") {
    togglePause();
  }
});

document.addEventListener("keyup", event => {

  const key = event.key.toLowerCase();

  if (key === "arrowleft" || key === "a") {
    input.left = false;
  }

  if (key === "arrowright" || key === "d") {
    input.right = false;
  }
});

// ========================================
// MOBILE TOUCH CONTROLS
// ========================================

function setupTouch(buttonId, direction) {

  const button = document.getElementById(buttonId);

  button.addEventListener("pointerdown", event => {

    event.preventDefault();

    input[direction] = true;

    button.setPointerCapture(event.pointerId);
  });

  function release(event) {

    event.preventDefault();
    input[direction] = false;
  }

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    input[direction] = false;
  });
}

setupTouch("leftBtn", "left");
setupTouch("rightBtn", "right");

// ========================================
// BUTTON EVENTS
// ========================================

startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", () => {
  startGame();
});

pauseBtn.addEventListener("click", togglePause);

// ========================================
// INITIAL SCREEN
// ========================================

ctx.fillStyle = "#17613a";
ctx.fillRect(0, 0, W, H);

drawRoad(0);

drawCar(
  player.x,
  player.y,
  player.color,
  player.w,
  player.h
);

bestText.textContent = best;
