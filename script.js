const gridContainer = document.getElementById('gridContainer');
const rowsInput = document.getElementById('rowsInput');
const colsInput = document.getElementById('colsInput');
const buildBtn = document.getElementById('buildBtn');
const startBtn = document.getElementById('startBtn');
const patternBtn = document.getElementById('patternBtn');
const patternLabel = document.getElementById('patternLabel');
const livesDisplay = document.getElementById('livesDisplay');
const timerDisplay = document.getElementById('timerDisplay');
const scoreDisplay = document.getElementById('scoreDisplay');
const roundDisplay = document.getElementById('roundDisplay');
const messageEl = document.getElementById('message');

let gameState = {
  rows: 16,
  cols: 10,
  pattern: 1,
  lives: 5,
  score: 0,
  round: 1,
  timer: 30,
  isRunning: false,
  blueTotal: 0,
  collected: new Set(),
  playerPos: { r: 0, c: 0 },
  timerId: null,
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function setMessage(text, type = '') {
  messageEl.textContent = text;
  messageEl.className = 'message';
  if (type) messageEl.classList.add(type);
}

function buildGrid() {
  if (gameState.isRunning) return;
  const rows = Math.max(10, parseInt(rowsInput.value) || 10);
  const cols = Math.max(10, parseInt(colsInput.value) || 10);
  gameState.rows = rows;
  gameState.cols = cols;

  const maxWidth = Math.min(window.innerWidth * 0.95, 960);
  const maxHeight = Math.min(window.innerHeight * 0.65, 720);
  const cellByWidth = Math.floor(maxWidth / cols);
  const cellByHeight = Math.floor(maxHeight / rows);
  const cellSize = clamp(Math.min(cellByWidth, cellByHeight, 40), 18, 40);
  document.documentElement.style.setProperty('--cell-size', `${cellSize}px`);

  gridContainer.style.gridTemplateRows = `repeat(${rows}, var(--cell-size))`;
  gridContainer.style.gridTemplateColumns = `repeat(${cols}, var(--cell-size))`;
  gridContainer.innerHTML = '';
  gameState.collected.clear();
  gameState.blueTotal = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;
      const type = getTileType(r, c, rows, cols, gameState.pattern);
      cell.dataset.type = type;
      cell.classList.add(type);
      cell.textContent = '';
      gridContainer.appendChild(cell);
      if (type === 'blue') gameState.blueTotal++;
    }
  }

  gameState.playerPos = { r: Math.floor(rows / 2), c: Math.floor(cols / 2) };
  injectPlayer();
  setMessage('Grid ready. Click Start Game.');
  updateDisplays();
}

function getTileType(r, c, rows, cols, pattern) {
  if (pattern === 1) {
    if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) return 'green';
    if ((r + c) % 9 === 2) return 'blue';
    if ((r + c) % 7 === 0) return 'red';
    if (Math.abs(r - c) === 2) return 'red';
    return 'green';
  }

  if (pattern === 2) {
    if (r % 3 === 0 || c % 4 === 0) return 'green';
    if ((r - c) % 8 === 0 || (r + c) % 10 === 0) return 'blue';
    if ((r + c) % 12 === 3) return 'red';
    return 'green';
  }

  return 'green';
}

function injectPlayer() {
  const row = gameState.playerPos.r;
  const col = gameState.playerPos.c;
  const prevCell = gridContainer.querySelector('.cell.player');
  if (prevCell) prevCell.classList.remove('player');
  const index = row * gameState.cols + col;
  const cell = gridContainer.children[index];
  if (!cell) return;
  cell.classList.add('player');
}

function updateDisplays() {
  livesDisplay.textContent = gameState.lives;
  timerDisplay.textContent = gameState.timer;
  scoreDisplay.textContent = gameState.score;
  roundDisplay.textContent = gameState.round;
  patternLabel.textContent = `Pattern ${gameState.pattern}`;
}

function startGame() {
  if (gameState.isRunning) return;
  if (gameState.blueTotal === 0) {
    setMessage('No blue tiles on grid - rebuild first.', 'lose');
    return;
  }
  gameState.isRunning = true;
  gameState.timer = 30;
  gameState.lives = 5;
  gameState.score = 0;
  gameState.collected.clear();
  gameState.round = 1;
  gameState.playerPos = { r: Math.floor(gameState.rows / 2), c: Math.floor(gameState.cols / 2) };
  injectPlayer();
  setMessage('Game started!');
  updateDisplays();
  if (gameState.timerId) clearInterval(gameState.timerId);
  gameState.timerId = setInterval(() => {
    gameState.timer -= 1;
    updateDisplays();
    if (gameState.timer <= 0) {
      endGame(false, 'Time is up!');
    }
  }, 1000);
}

function endGame(win, text) {
  gameState.isRunning = false;
  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
  setMessage(text, win ? 'win' : 'lose');
}

function movePlayer(dr, dc) {
  if (!gameState.isRunning) return;
  const nr = clamp(gameState.playerPos.r + dr, 0, gameState.rows - 1);
  const nc = clamp(gameState.playerPos.c + dc, 0, gameState.cols - 1);
  gameState.playerPos = { r: nr, c: nc };
  injectPlayer();
  const cell = gridContainer.children[nr * gameState.cols + nc];
  const type = cell.dataset.type;

  if (type === 'blue' && !gameState.collected.has(`${nr}-${nc}`)) {
    gameState.score += 10;
    gameState.collected.add(`${nr}-${nc}`);
    cell.dataset.type = 'collected';
    cell.classList.remove('blue');
    cell.classList.add('collected');
    if (gameState.collected.size >= gameState.blueTotal) {
      onRoundComplete();
      return;
    }
  }

  if (type === 'red') {
    gameState.lives -= 1;
    cell.classList.add('blink');
    setTimeout(() => {
      cell.classList.remove('blink');
    }, 500);
    updateDisplays();
    if (gameState.lives <= 0) {
      endGame(false, 'All lives lost!');
    }
  }

  updateDisplays();
}

function onRoundComplete() {
  if (!gameState.isRunning) return;
  if (gameState.pattern === 1) {
    setMessage('Pattern 1 complete! Starting Pattern 2...', 'transition');
    if (gameState.timerId) {
      clearInterval(gameState.timerId);
      gameState.timerId = null;
    }
    setTimeout(() => {
      gameState.pattern = 2;
      gameState.round = 2;
      setMessage('Pattern 2 started. Collect all blue tiles.');
      rebuildForPattern(false);
      gameState.isRunning = true;
    }, 900);
  } else {
    endGame(true, 'All patterns complete! You win!');
  }
}

function rebuildForPattern(resetScore = true) {
  const rows = gameState.rows;
  const cols = gameState.cols;
  gameState.collected.clear();
  gameState.blueTotal = 0;
  gridContainer.innerHTML = '';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;
      const type = getTileType(r, c, rows, cols, gameState.pattern);
      cell.dataset.type = type;
      cell.classList.add(type);
      gridContainer.appendChild(cell);
      if (type === 'blue') gameState.blueTotal++;
    }
  }
  gameState.playerPos = { r: Math.floor(rows / 2), c: Math.floor(cols / 2) };
  injectPlayer();
  gameState.timer = 30;
  gameState.lives = 5;
  if (resetScore) gameState.score = 0;
  updateDisplays();
  if (gameState.timerId) clearInterval(gameState.timerId);
  gameState.timerId = setInterval(() => {
    gameState.timer -= 1;
    updateDisplays();
    if (gameState.timer <= 0) endGame(false, 'Time is up!');
  }, 1000);
}

buildBtn.addEventListener('click', () => {
  if (gameState.isRunning) return;
  buildGrid();
});

startBtn.addEventListener('click', () => {
  startGame();
});

patternBtn.addEventListener('click', () => {
  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
  gameState.isRunning = false;
  gameState.pattern = gameState.pattern === 1 ? 2 : 1;
  gameState.round = 1;
  gameState.collected.clear();
  setMessage(`Switched to Pattern ${gameState.pattern}. Build and start to play.`, 'transition');
  buildGrid();
});

rowsInput.addEventListener('change', buildGrid);
colsInput.addEventListener('change', buildGrid);

const animateBtn = document.getElementById('animateBtn');
let growInterval = null;

function startAutoGrow() {
  if (gameState.isRunning) return;
  if (growInterval) clearInterval(growInterval);

  setMessage('Animating grid growth: +1 row per second', 'transition');
  growInterval = setInterval(() => {
    let next = gameState.rows + 1;
    if (next > 30) {
      clearInterval(growInterval);
      growInterval = null;
      setMessage('Grid animation complete (max 30 rows).', 'win');
      return;
    }
    rowsInput.value = next;
    buildGrid();
  }, 1000);
}

animateBtn.addEventListener('click', startAutoGrow);

window.addEventListener('keydown', (e) => {
  if (!gameState.isRunning) return;
  switch (e.key) {
    case 'ArrowUp': movePlayer(-1, 0); e.preventDefault(); break;
    case 'ArrowDown': movePlayer(1, 0); e.preventDefault(); break;
    case 'ArrowLeft': movePlayer(0, -1); e.preventDefault(); break;
    case 'ArrowRight': movePlayer(0, 1); e.preventDefault(); break;
  }
});

buildGrid();
