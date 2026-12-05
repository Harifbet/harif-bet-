const COUNTDOWN_SECONDS = 10;
const BALANCE = 0.00;

let phase = "FLYING";
let mult = 1.00;
let crashAt = 3.25;
let soundOn = true;
let phaseStartTime = Date.now();
let lastBeepSec = COUNTDOWN_SECONDS + 1;
let sunAngle = 0;
let history = [2.85, 1.00, 1.99, 4.85, 2.20, 4.07, 11.40];
let autoModes = [false, false];
let audioCtx = null;
let toastTimer = null;

function playTone(freq, dur, type, vol) {
  if (!soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol || 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (e) {}
}

function showNotice(text) {
  const toast = document.getElementById("noticeToast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 1800);
}

function formatMoney(n) {
  return Number(n || 0).toFixed(2);
}

function getSlotAmount(idx) {
  const input = document.getElementById("betInput" + idx);
  if (!input) return 1;
  const val = parseFloat(input.value);
  return Number.isFinite(val) && val >= 1 ? Number(val.toFixed(2)) : 1;
}

function updateSlotUI(idx) {
  const btn = document.getElementById("actionBtn" + idx);
  if (!btn) return;
  const amt = formatMoney(getSlotAmount(idx));
  const title = autoModes[idx] ? "AUTO BET" : "BET";
  btn.innerHTML = '<span class="btn-title">' + title + '</span><span class="btn-sub">' + amt + ' ETB</span>';
}

window.changeAmount = function (idx, delta) {
  const input = document.getElementById("betInput" + idx);
  if (!input) return;
  const next = Math.max(1, getSlotAmount(idx) + delta);
  input.value = next;
  updateSlotUI(idx);
  playTone(delta > 0 ? 640 : 520, 0.08, "sine", 0.22);
};

window.setAmount = function (idx, amount) {
  const input = document.getElementById("betInput" + idx);
  if (!input) return;
  input.value = amount;
  updateSlotUI(idx);
  playTone(700, 0.08, "sine", 0.22);
};

window.setMode = function (idx, isAuto) {
  autoModes[idx] = isAuto;
  const tabBet = document.getElementById("tabBet" + idx);
  const tabAuto = document.getElementById("tabAuto" + idx);
  if (tabBet && tabAuto) {
    tabBet.classList.toggle("active", !isAuto);
    tabAuto.classList.toggle("active", isAuto);
  }
  updateSlotUI(idx);
  playTone(isAuto ? 680 : 560, 0.08, "sine", 0.22);
};

window.placeBet = function (idx) {
  const amt = getSlotAmount(idx);
  if (BALANCE < amt) {
    playTone(210, 0.18, "sawtooth", 0.25);
    showNotice("Insufficient balance (" + formatMoney(BALANCE) + " ETB)");
  }
};

window.toggleSound = function () {
  soundOn = !soundOn;
  const btn = document.getElementById("soundToggle");
  if (btn) btn.textContent = soundOn ? "🔊" : "🔇";
  if (soundOn) playTone(820, 0.14, "sine", 0.28);
};

function renderHistory() {
  const strip = document.getElementById("historyStrip");
  if (!strip) return;
  strip.innerHTML = history
    .slice(0, 14)
    .map(function (x) {
      const cls = x < 2 ? "low" : x < 10 ? "mid" : "high";
      return '<span class="round-pill ' + cls + '">' + Number(x).toFixed(2) + 'x</span>';
    })
    .join("");
}

function pickCrashPoint() {
  const r = Math.random();
  if (r < 0.08) return 1.20;
  return Math.min(Math.max(1.25, Number((0.99 / (1 - r * 0.95)).toFixed(2))), 40.00);
}

function drawBackground(ctx, w, h) {
  ctx.fillStyle = "#080a0f";
  ctx.fillRect(0, 0, w, h);

  const ox = 18;
  const oy = h - 18;
  const rays = 24;
  const radius = Math.hypot(w, h) * 1.2;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(sunAngle);
  for (let i = 0; i < rays; i++) {
    if (i % 2 === 0) {
      const a1 = (i / rays) * Math.PI * 2;
      const a2 = ((i + 0.5) / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, a1, a2);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
      ctx.fill();
    }
  }
  ctx.restore();

  const glow = ctx.createRadialGradient(ox, oy, 5, ox, oy, 200);
  glow.addColorStop(0, "rgba(229, 25, 55, 0.25)");
  glow.addColorStop(1, "rgba(229, 25, 55, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
}

function drawPlane(ctx, x, y, angleRad, propPhase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  ctx.fillStyle = "#e51937";
  ctx.strokeStyle = "#ff4d67";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(18, -7, -6, -6);
  ctx.lineTo(-26, -4);
  ctx.lineTo(-32, -14);
  ctx.lineTo(-25, -14);
  ctx.lineTo(-19, -4);
  ctx.lineTo(-29, 3);
  ctx.quadraticCurveTo(-8, 7, 16, 5);
  ctx.quadraticCurveTo(26, 4, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#b91029";
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.lineTo(-10, 14);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-3, 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#161a24";
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.quadraticCurveTo(5, -6, -3, -3);
  ctx.lineTo(12, -2);
  ctx.closePath();
  ctx.fill();

  const bladeH = 12 * Math.abs(Math.sin(propPhase)) + 3;
  ctx.strokeStyle = "#ff4d67";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(31, -bladeH);
  ctx.lineTo(31, bladeH);
  ctx.stroke();

  ctx.restore();
}

function renderScene(progress, mode, timeSec) {
  const canvas = document.getElementById("flightCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  drawBackground(ctx, w, h);

  if (mode === "COUNTDOWN") {
    drawPlane(ctx, 46, h - 26, -0.06, timeSec * 12);
    return;
  }

  const sx = 24;
  const sy = h - 22;
  const ex = sx + progress * (w - 86);
  const ey = sy - Math.pow(progress, 1.32) * (h - 70);
  const cx = sx + (ex - sx) * 0.58;
  const cy = sy;

  if (progress > 0.005) {
    const grad = ctx.createLinearGradient(0, ey, 0, sy);
    grad.addColorStop(0, "rgba(229, 25, 55, 0.45)");
    grad.addColorStop(1, "rgba(229, 25, 55, 0.04)");

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.lineTo(ex, sy);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.shadowColor = "#ff1f3d";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.strokeStyle = "#ff1f3d";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    const pitch = Math.max(-0.48, Math.min(-0.12, Math.atan2(ey - cy, ex - cx)));
    drawPlane(ctx, ex, ey, pitch, timeSec * 36);
  }
}

function beginFlight(now) {
  phase = "FLYING";
  phaseStartTime = now;
  mult = 1.00;
  crashAt = pickCrashPoint();

  document.getElementById("flewAwayLabel").style.display = "none";
  document.getElementById("countdownBox").style.display = "none";
  const multEl = document.getElementById("multiplierDisplay");
  multEl.style.display = "block";
  multEl.classList.remove("crashed");
  multEl.textContent = "1.00x";

  playTone(480, 0.16, "sine", 0.22);
}

function beginCrash(now) {
  phase = "CRASHED";
  phaseStartTime = now;

  history.unshift(crashAt);
  renderHistory();

  document.getElementById("flewAwayLabel").style.display = "block";
  document.getElementById("countdownBox").style.display = "none";
  const multEl = document.getElementById("multiplierDisplay");
  multEl.style.display = "block";
  multEl.classList.add("crashed");
  multEl.textContent = crashAt.toFixed(2) + "x";

  playTone(165, 0.35, "sawtooth", 0.24);
}

function beginCountdown(now) {
  phase = "COUNTDOWN";
  phaseStartTime = now;
  lastBeepSec = COUNTDOWN_SECONDS + 1;

  document.getElementById("flewAwayLabel").style.display = "none";
  document.
  getElementById("multiplierDisplay").style.display = "none";
  document.getElementById("countdownBox").style.display = "flex";
  document.getElementById("countdownText").textContent = "START IN " + COUNTDOWN_SECONDS + "s";
  document.getElementById("countdownFill").style.width = "100%";
}

function tick() {
  const now = Date.now();
  const elapsed = (now - phaseStartTime) / 1000;
  sunAngle += 0.004;

  if (phase === "FLYING") {
    mult = Number(Math.max(1.00, Math.pow(1.13, elapsed * 2.5)).toFixed(2));
    if (mult >= crashAt) {
      mult = crashAt;
      beginCrash(now);
    } else {
      document.getElementById("multiplierDisplay").textContent = mult.toFixed(2) + "x";
      const baseProg = Math.min(0.84, elapsed / 4.2);
      const hover = elapsed > 4.2 ? Math.sin((elapsed - 4.2) * 2.4) * 0.035 : 0;
      renderScene(baseProg + hover, "FLYING", elapsed);
    }
  } else if (phase === "CRASHED") {
    renderScene(1, "CRASHED", elapsed);
    if (elapsed >= 1.8) {
      beginCountdown(now);
    }
  } else if (phase === "COUNTDOWN") {
    const remFloat = Math.max(0, COUNTDOWN_SECONDS - elapsed);
    const remSec = Math.max(1, Math.ceil(remFloat));
    document.getElementById("countdownFill").style.width = ((remFloat / COUNTDOWN_SECONDS) * 100).toFixed(1) + "%";

    if (remSec !== lastBeepSec) {
      lastBeepSec = remSec;
      document.getElementById("countdownText").textContent = "START IN " + remSec + "s";
      playTone(540, 0.07, "sine", 0.14);
    }

    renderScene(0, "COUNTDOWN", elapsed);

    if (elapsed >= COUNTDOWN_SECONDS) {
      beginFlight(now);
    }
  }
}

function initGame() {
  document.getElementById("balanceDisplay").textContent = formatMoney(BALANCE) + " ETB";
  renderHistory();
  updateSlotUI(0);
  updateSlotUI(1);
  beginFlight(Date.now());
  setInterval(tick, 40);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGame);
} else {
  initGame();
}