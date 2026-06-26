let boardCells = [];
let animating = false;
let resizeObserver = null;

function initGame() {
  BOARD.clearPathCache();
  GAME.init();
  buildBoard();
  renderPlayers();
  updateUI();
  clearLog();
  logEvent('Gioco dell\'Oca NSFW Edition iniziato!');
  logEvent(`${GAME.currentPlayer.name} tira i dadi per primo.`);
  document.getElementById('roll-btn').disabled = false;
}

function buildBoard() {
  const container = document.getElementById('board');
  container.innerHTML = '';
  boardCells = BOARD.generatePath();
  const arrows = BOARD.getPathArrows();
  const turns = BOARD.getTurnIndices();

  boardCells.forEach((cell, index) => {
    const num = index + 1;
    const isTurn = turns.includes(num);
    const showArrow = arrows[index] && arrows[index] !== '🏁';

    const div = document.createElement('div');
    div.className = `cell ${BOARD.getSquareStyle(num)}${isTurn ? ' turn' : ''}`;
    div.id = `cell-${num}`;
    div.dataset.pathPos = num;

    if (num === 1) div.classList.add('start');
    if (num === 63) div.classList.add('end');

    const icon = BOARD.getSquareIcon(num);
    const info = BOARD.getSquareInfo(num);

    let arrowHtml = '';
    if (showArrow) {
      const dirMap = { '→': 'right', '↑': 'up', '←': 'left', '↓': 'down' };
      const dir = dirMap[arrows[index]] || '';
      if (dir) div.dataset.arrow = dir;
      arrowHtml = `<span class="cell-arrow">${arrows[index]}</span>`;
    } else if (arrows[index] === '🏁') {
      arrowHtml = `<span class="cell-arrow finish">🏁</span>`;
    }

    div.innerHTML = `
      <span class="cell-num">${num}</span>
      ${icon ? `<span class="cell-icon">${icon}</span>` : ''}
      <span class="cell-label">${info?.label || ''}</span>
      ${arrowHtml}
      <div class="player-tokens" id="tokens-${num}"></div>
    `;

    div.style.gridRow = cell.row + 1;
    div.style.gridColumn = cell.col + 1;
    container.appendChild(div);
  });

  drawPathConnectors();
}

function drawPathConnectors() {
  const wrapper = document.querySelector('.board-wrapper');
  const board = document.getElementById('board');
  if (!wrapper || !board) return;

  let svg = document.getElementById('path-svg');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'path-svg';
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.pointerEvents = 'none';
    svg.style.zIndex = '0';
    if (getComputedStyle(wrapper).position === 'static') {
      wrapper.style.position = 'relative';
    }
    wrapper.insertBefore(svg, board.nextSibling || board);
  }

  requestAnimationFrame(() => {
    const wrapperRect = wrapper.getBoundingClientRect();
    const cells = boardCells;
    const points = cells.map((_, i) => {
      const el = document.getElementById(`cell-${i + 1}`);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return {
        x: rect.left - wrapperRect.left + rect.width / 2,
        y: rect.top - wrapperRect.top + rect.height / 2,
      };
    });

    if (points.some(p => !p)) return;

    const w = wrapperRect.width;
    const h = wrapperRect.height;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.innerHTML = '';

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '12');
    marker.setAttribute('markerHeight', '8');
    marker.setAttribute('refX', '10');
    marker.setAttribute('refY', '4');
    marker.setAttribute('orient', 'auto');

    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', '0 0, 10 4, 0 8');
    poly.setAttribute('fill', '#ff0066');
    marker.appendChild(poly);
    defs.appendChild(marker);

    const glowFilter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    glowFilter.setAttribute('id', 'path-glow');
    const blur = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
    blur.setAttribute('stdDeviation', '4');
    blur.setAttribute('result', 'blur');
    glowFilter.appendChild(blur);
    const merge = document.createElementNS('http://www.w3.org/2000/svg', 'feMerge');
    const mergeNode1 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    mergeNode1.setAttribute('in', 'blur');
    const mergeNode2 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    mergeNode2.setAttribute('in', 'SourceGraphic');
    merge.appendChild(mergeNode1);
    merge.appendChild(mergeNode2);
    glowFilter.appendChild(merge);
    defs.appendChild(glowFilter);

    svg.appendChild(defs);

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const straight = prev.x === curr.x || prev.y === curr.y;
      if (straight) {
        d += ` L ${curr.x} ${curr.y}`;
      } else {
        const mx = (prev.x + curr.x) / 2;
        const my = (prev.y + curr.y) / 2;
        d += ` Q ${mx},${prev.y} ${curr.x},${curr.y}`;
      }
    }

    const fillPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    fillPath.setAttribute('d', d);
    fillPath.setAttribute('fill', 'none');
    fillPath.setAttribute('stroke', 'rgba(255,0,102,0.3)');
    fillPath.setAttribute('stroke-width', '12');
    fillPath.setAttribute('stroke-linecap', 'round');
    fillPath.setAttribute('stroke-linejoin', 'round');
    fillPath.setAttribute('filter', 'url(#path-glow)');
    svg.appendChild(fillPath);

    const mainPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    mainPath.setAttribute('d', d);
    mainPath.setAttribute('fill', 'none');
    mainPath.setAttribute('stroke', 'rgba(255,0,102,0.6)');
    mainPath.setAttribute('stroke-width', '3');
    mainPath.setAttribute('stroke-linecap', 'round');
    mainPath.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(mainPath);

    const dirPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    dirPath.setAttribute('d', d);
    dirPath.setAttribute('fill', 'none');
    dirPath.setAttribute('stroke', '#ff0066');
    dirPath.setAttribute('stroke-width', '1.8');
    dirPath.setAttribute('stroke-dasharray', '4,10');
    dirPath.setAttribute('stroke-linecap', 'round');
    dirPath.setAttribute('marker-end', 'url(#arrowhead)');
    svg.appendChild(dirPath);
  });
}

function setupPathObserver() {
  if (resizeObserver) resizeObserver.disconnect();
  const wrapper = document.querySelector('.board-wrapper');
  if (!wrapper) return;
  resizeObserver = new ResizeObserver(() => {
    if (boardCells.length) drawPathConnectors();
  });
  resizeObserver.observe(wrapper);
}

function renderPlayers() {
  document.querySelectorAll('.player-tokens').forEach(el => el.innerHTML = '');

  GAME.players.forEach(p => {
    const pos = p.position === 0 ? 1 : p.position;
    const container = document.getElementById(`tokens-${pos}`);
    if (!container) return;

    let token = document.getElementById(`token-${p.id}`);
    if (!token) {
      token = document.createElement('div');
      token.className = 'player-token';
      token.id = `token-${p.id}`;
      token.textContent = p.name[0];
      token.title = p.name;
    }
    token.style.background = p.color;
    token.style.borderColor = p.color;
    container.appendChild(token);
  });
}

function updateUI() {
  const p = GAME.currentPlayer;
  const cpEl = document.getElementById('current-player');
  cpEl.textContent = p.name;
  cpEl.style.color = p.color;
  document.getElementById('dice-result').textContent = GAME.diceValue || '?';

  document.querySelectorAll('.player-info').forEach((el, i) => {
    const player = GAME.players[i];
    if (!player) return;
    const avatar = el.querySelector('.pi-avatar');
    avatar.style.background = player.color;
    avatar.style.color = i === 3 ? '#1a0800' : '#fff';
    avatar.textContent = player.name[0];
    el.querySelector('.pi-name').textContent = player.name;
    el.querySelector('.pi-pos').textContent = player.position ? `Casella ${player.position}` : 'Partenza';
    el.classList.toggle('active', i === GAME.currentPlayerIndex);
  });
}

function rollDice() {
  if (animating) return;

  animating = true;
  const btn = document.getElementById('roll-btn');
  btn.disabled = true;

  const diceEl = document.getElementById('dice');
  diceEl.classList.add('rolling');

  let count = 0;
  const interval = setInterval(() => {
    diceEl.textContent = getDiceEmoji(Math.floor(Math.random() * 6) + 1);
    count++;
    if (count > 12) {
      clearInterval(interval);
      const realRoll = GAME.rollDice();
      GAME.diceValue = realRoll;
      diceEl.textContent = getDiceEmoji(realRoll);
      diceEl.classList.remove('rolling');

      diceEl.style.transform = 'scale(1.2)';
      setTimeout(() => { diceEl.style.transform = ''; }, 200);

      logEvent(`${GAME.currentPlayer.name} ha tirato ${realRoll}!`);
      setTimeout(() => executeMove(realRoll), 350);
    }
  }, 70);
}

function getDiceEmoji(val) {
  return ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][val - 1];
}

function executeMove(steps) {
  const player = GAME.currentPlayer;
  const oldPos = GAME.movePlayer(player.id, steps);

  animateToken(player.id, oldPos === 0 ? 1 : oldPos, player.position || 1, () => {
    processSquareRecursive(player.id, 0);
  });
}

function processSquareRecursive(playerId, depth) {
  if (depth > 10) { finishTurn(); return; }

  const player = GAME.players[playerId];
  const squareNum = player.position;

  updateUI();
  logEvent(`${player.name} → Casella ${squareNum}`);

  if (squareNum === 63) {
    highlightWin(player);
    return;
  }

  GAME.processSquare(player.id, squareNum, (result) => {
    if (!result) { afterSpecialResolved(playerId); return; }

    logEvent(`${result.label}: ${result.desc}`);

    if (result.newPos !== undefined && result.newPos !== squareNum) {
      const from = squareNum === 0 ? 1 : squareNum;
      const to = result.newPos === 0 ? 1 : result.newPos;
      animateToken(player.id, from, to, () => {
        renderPlayers();
        updateUI();
        if (result.extra) logEvent(result.extra);
        processSquareRecursive(playerId, depth + 1);
      });
    } else {
      if (result.extra) logEvent(result.extra);
      if (result.type === 'nsfw') {
        showNsfwModal(result, () => afterSpecialResolved(playerId));
      } else {
        showEventModal(result, () => afterSpecialResolved(playerId));
      }
    }
  });
}

function afterSpecialResolved(playerId) {
  renderPlayers();
  updateUI();
  finishTurn();
}

function animateToken(playerId, fromPos, toPos, callback) {
  const token = document.getElementById(`token-${playerId}`);
  if (!token) { renderPlayers(); if (callback) callback(); return; }

  let current = fromPos;
  const target = toPos;
  const step = target >= current ? 1 : -1;

  function stepMovement() {
    if (current === target) {
      renderPlayers();
      if (callback) callback();
      return;
    }
    current += step;
    const container = document.getElementById(`tokens-${current}`);
    if (container && token.parentElement !== container) {
      container.appendChild(token);
    }
    updateUI();
    setTimeout(stepMovement, 90);
  }

  setTimeout(stepMovement, 40);
}

function finishTurn() {
  GAME.moveInProgress = false;

  if (GAME.bonusTurn) {
    GAME.bonusTurn = false;
    animating = false;
    document.getElementById('roll-btn').disabled = false;
    updateUI();
    logEvent(`${GAME.currentPlayer.name} rilancia per l'Oca!`);
    return;
  }

  const winner = GAME.checkWinner();
  if (winner) { highlightWin(winner); return; }

  const skipped = GAME.nextTurn();
  skipped.forEach(idx => logEvent(`${GAME.players[idx].name} salta il turno!`));
  updateUI();
  animating = false;
  document.getElementById('roll-btn').disabled = false;
}

function showEventModal(result, callback) {
  const modal = document.getElementById('event-modal');
  modal.className = 'modal';
  document.getElementById('event-title').textContent = result.label;
  document.getElementById('event-desc').textContent = result.desc;
  document.getElementById('event-extra').textContent = result.extra || '';
  modal.classList.remove('hidden');

  const btn = modal.querySelector('.modal-close');
  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);
  newBtn.textContent = 'Continua';
  newBtn._cb = callback;
  newBtn.onclick = () => {
    modal.classList.add('hidden');
    if (newBtn._cb) newBtn._cb();
  };
  newBtn._cb = callback;
}

function showNsfwModal(result, callback) {
  const modal = document.getElementById('event-modal');
  modal.className = 'modal nsfw-modal';
  document.getElementById('event-title').textContent = `🔥 ${result.label} 🔥`;
  document.getElementById('event-desc').textContent = result.desc;
  document.getElementById('event-extra').textContent = result.extra || '';
  modal.classList.remove('hidden');

  const btn = modal.querySelector('.modal-close');
  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);
  newBtn.textContent = 'Fatto! 🔥';
  newBtn._cb = callback;
  newBtn.onclick = () => {
    modal.classList.add('hidden');
    modal.className = 'modal';
    if (newBtn._cb) newBtn._cb();
  };
  newBtn._cb = callback;
}

function highlightWin(player) {
  document.getElementById('roll-btn').disabled = true;

  const modal = document.getElementById('event-modal');
  modal.className = 'modal win-modal';
  document.getElementById('event-title').textContent = `🏆 ${player.name} VINCE! 🏆`;
  document.getElementById('event-desc').textContent = `${player.name} ha conquistato la casella 63!`;
  document.getElementById('event-extra').textContent = `Complimenti, ${player.name}! Sei il/la più caldo/a del gruppo! 🔥`;
  modal.classList.remove('hidden');

  const btn = modal.querySelector('.modal-close');
  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);
  newBtn.textContent = '🎉 HO VINTO! 🎉';
  newBtn.onclick = () => {
    modal.classList.add('hidden');
    modal.className = 'modal';
    animating = false;
  };

  logEvent(`🏆 ${player.name} ha vinto la partita!`);
  launchConfetti();
}

function launchConfetti() {
  const container = document.getElementById('confetti-container');
  container.style.display = 'block';
  container.innerHTML = '';

  const colors = ['#ff0066', '#ff3399', '#ffd700', '#ff6600', '#33ddff', '#33dd77', '#ff3344', '#cc44ff'];

  for (let i = 0; i < 80; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.top = '-10px';
    piece.style.background = colors[i % colors.length];
    piece.style.width = (6 + Math.random() * 8) + 'px';
    piece.style.height = (6 + Math.random() * 8) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.animationDuration = (2 + Math.random() * 2) + 's';
    piece.style.animationDelay = (Math.random() * 1.5) + 's';
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    container.appendChild(piece);
  }

  setTimeout(() => {
    container.style.display = 'none';
    container.innerHTML = '';
  }, 5000);
}

function logEvent(msg) {
  const log = document.getElementById('game-log');
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = `▸ ${msg}`;
  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;
}

function clearLog() {
  document.getElementById('game-log').innerHTML = '';
}

function restartGame() {
  animating = false;
  GAME.moveInProgress = false;
  const modal = document.getElementById('event-modal');
  modal.classList.add('hidden');
  modal.className = 'modal';

  const confetti = document.getElementById('confetti-container');
  confetti.style.display = 'none';
  confetti.innerHTML = '';

  document.getElementById('roll-btn').disabled = false;
  initGame();
}

document.addEventListener('DOMContentLoaded', () => {
  initGame();
  setupPathObserver();
  document.getElementById('roll-btn').addEventListener('click', rollDice);
  document.getElementById('restart-btn').addEventListener('click', restartGame);
});
