const TOTAL_NUMBERS = 80;
const MAX_PICKS = 10;
const DRAW_COUNT = 20;

let balance = 0.0;
let stake = 2;
let selected = new Set();
let isDrawing = false;
let secondsLeft = 23;

const PAYOUTS = {
  0: 0,
  1: 0,
  2: 0.5,
  3: 2,
  4: 5,
  5: 15,
  6: 40,
  7: 100,
  8: 250,
  9: 500,
  10: 1000,
};

function getEl(id) {
  return document.getElementById(id);
}

function setStatus(msg) {
  const bar = getEl("statusBar");
  if (bar) bar.textContent = msg;
}

function clearDrawStates() {
  document.querySelectorAll(".num-cell").forEach((cell) => {
    cell.classList.remove("drawn", "hit");
  });
}

function togglePick(num) {
  if (isDrawing) return;
  clearDrawStates();

  if (selected.has(num)) {
    selected.delete(num);
  } else {
    if (selected.size >= MAX_PICKS) {
      setStatus("Maximum 10 numbers allowed.");
      return;
    }
    selected.add(num);
  }

  setStatus(`${selected.size} / ${MAX_PICKS} numbers selected.`);
  syncUI();
}

function quickPickTen() {
  if (isDrawing) return;
  clearDrawStates();
  selected.clear();

  const pool = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pool.slice(0, MAX_PICKS).forEach((n) => selected.add(n));
  setStatus("10 random numbers picked.");
  syncUI();
}

function changeStake(delta) {
  if (isDrawing) return;
  stake = Math.max(1, stake + delta);
  syncUI();
}

function multiplyStake(factor) {
  if (isDrawing) return;
  stake = Math.max(1, stake * factor);
  syncUI();
}

function setMaxStake() {
  if (isDrawing) return;
  stake = Math.max(1, Math.floor(balance) || 1);
  syncUI();
}

function resetRound() {
  if (isDrawing) return;
  selected.clear();
  clearDrawStates();
  setStatus("Round reset. Choose up to 10 numbers.");
  syncUI();
}

function toggleHelp() {
  setStatus("Pick 1–10 numbers (1–80), set stake, and press BET.");
}

function switchTab(btnEl, tabName) {
  document.querySelectorAll(".sub-nav-item").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  setStatus(`${tabName.toUpperCase()} view active.`);
}

function draw20Numbers() {
  const pool = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, DRAW_COUNT);
}

function placeBetAndDraw() {
  if (isDrawing) return;

  if (selected.size === 0) {
    setStatus("Select at least 1 number first.");
    return;
  }
  if (stake > balance) {
    setStatus(`Insufficient balance (${balance.toFixed(2)} ETB).`);
    return;
  }

  isDrawing = true;
  const betBtn = getEl("betBtn");
  if (betBtn) betBtn.disabled = true;
  clearDrawStates();

  balance -= stake;
  syncUI();
  setStatus("Drawing 20 numbers...");

  const grid = getEl("numberGrid");
  const drawn = draw20Numbers();
  let hits = 0;

  drawn.forEach((num, idx) => {
    setTimeout(() => {
      const cell = grid ? grid.querySelector(`[data-num="${num}"]`) : null;
      if (cell) {
        cell.classList.add("drawn");
        if (selected.has(num)) {
          hits++;
          cell.classList.add("hit");
        }
      }

      if (idx === drawn.length - 1) {
        const mult = PAYOUTS[hits] || 0;
        const win = stake * mult;
        balance += win;
        syncUI();

        setStatus(
          win > 0
            ? Hits: ${hits}/${selected.size} — Won ${win.toFixed(2)} ETB!
            : Hits: ${hits}/${selected.size} — No win this round.
        );

        isDrawing = false;
        if (betBtn) betBtn.disabled = false;
      }
    }, idx * 80);
  });
}

function syncUI() {
  const balanceEl = getEl("balanceDisplay");
  const stakeEl = getEl("stakeDisplay");
  if (balanceEl) balanceEl.textContent = ${balance.toFixed(2)} ETB;
  if (stakeEl) stakeEl.textContent = String(stake);

  document.querySelectorAll(".num-cell").forEach((cell) => {
    const num = Number(cell.dataset.num);
    cell.classList.toggle("selected", selected.has(num));
  });
}

function renderGrid() {
  const grid = getEl("numberGrid");
  if (!grid) return;
  grid.innerHTML = "";
  for (let n = 1; n <= TOTAL_NUMBERS; n++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "num-cell";
    cell.textContent = n;
    cell.dataset.num = String(n);
    cell.addEventListener("click", () => togglePick(n));
    grid.appendChild(cell);
  }
  syncUI();
}

function startCountdown() {
  const timerEl = getEl("timerDisplay");
  if (timerEl) {
    timerEl.textContent = 00:${String(secondsLeft).padStart(2, "0")};
  }
  setInterval(() => {
    if (!isDrawing) {
      secondsLeft = secondsLeft > 0 ? secondsLeft - 1 : 23;
      const el = getEl("timerDisplay");
      if (el) {
        el.textContent = 00:${String(secondsLeft).padStart(2, "0")};
      }
    }
  }, 1000);
}

window.addEventListener("DOMContentLoaded", () => {
  renderGrid();
  startCountdown();
});

if (document.readyState !== "loading") {
  renderGrid();
  startCountdown();
}