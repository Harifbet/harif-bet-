let currentUser = JSON.parse(localStorage.getItem('harifbet_user') || 'null');
let balance = parseFloat(localStorage.getItem('harifbet_balance'));
if (isNaN(balance)) balance = 0.00;
let selectedDepositMethod = 'Telebirr';

let aviatorRunning = false;
let aviatorCashed = false;
let aviatorMult = 1;
let aviatorCrash = 2;
let aviatorBet = 0;
let aviatorAnim = null;

let bingoCalled = [];
let bingoTimer = null;
let bingoActive = false;
let kenoSel = [];

function updateBal() {
  const f = balance.toFixed(2);
  document.getElementById('header-balance').textContent = f;
  document.getElementById('wallet-balance-val').textContent = f;
  document.getElementById('arena-balance').textContent = f;
  localStorage.setItem('harifbet_balance', f);
}

function toast(msg) {
  const t = document.getElementById('toast-msg');
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(window._tt);
  window._tt = setTimeout(() => {
    t.style.display = 'none';
  }, 3500);
}

function closeAll() {
  document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  aviatorRunning = false;
  cancelAnimationFrame(aviatorAnim);
  clearInterval(bingoTimer);
}

function setNav(id) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function openWallet() {
  closeAll();
  setNav('nav-wallet');
  document.getElementById('wallet-modal').classList.add('open');
  switchWTab('deposit');
}

function switchWTab(tab) {
  document.querySelectorAll('#wallet-modal .seg-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('wtab-' + tab).classList.add('active');
  document.getElementById('wallet-deposit-view').style.display = tab === 'deposit' ? 'block' : 'none';
  document.getElementById('wallet-withdraw-view').style.display = tab === 'withdraw' ? 'block' : 'none';
  document.getElementById('wallet-history-view').style.display = tab === 'history' ? 'block' : 'none';
  document.getElementById('wallet-balance-area').style.display = tab === 'withdraw' ? 'none' : 'block';
  if (tab === 'deposit') {
    document.getElementById('deposit-methods-list').style.display = 'block';
    document.getElementById('deposit-method-form').style.display = 'none';
  }
}

function openAccount() {
  closeAll();
  setNav('nav-account');
  document.getElementById('account-modal').classList.add('open');
  if (currentUser) {
    document.getElementById('auth-view').style.display = 'none';
    document.getElementById('profile-view').style.display = 'block';
    document.getElementById('profile-name').textContent = currentUser.name;
    document.getElementById('profile-phone').textContent = currentUser.phone;
  } else {
    document.getElementById('auth-view').style.display = 'block';
    document.getElementById('profile-view').style.display = 'none';
  }
}

function openGame(game, stake) {
  closeAll();
  document.getElementById('game-modal').classList.add('open');
  document.querySelectorAll('.game-stage').forEach(s => s.style.display = 'none');
  const titles = { aviator: 'Aviator', bingo: 'Harif Bingo', keno: 'Fast Keno', cards: 'FastCard' };
  document.getElementById('arena-game-title').textContent = titles[game] || 'Game';
  document.getElementById('play-' + game).style.display = 'block';
  if (game === 'bingo' && stake) document.getElementById('bingo-bet').value = stake;
  if (game === 'aviator') drawIdle();
}

function drawIdle() {
  const c = document.getElementById('aviator-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
}

function buildBingoCard() {
  clearInterval(bingoTimer);
  bingoActive = false;
  bingoCalled = [];
  document.getElementById('bingo-current-ball').textContent = '--';
  document.getElementById('bingo-history').textContent = 'Card ready!';
  document.getElementById('bingo-claim-btn').disabled = true;

  const board = document.getElementById('bingo-board');
  board.innerHTML = '';

  ['B', 'I', 'N', 'G', 'O'].forEach(l => {
    const h = document.createElement('div');
    h.className = 'bingo-head';
    h.textContent = l;
    board.appendChild(h);
  });

  const cols = [];
  for (let c = 0; c < 5; c++) {
    const p = [];
    for (let n = c * 15 + 1; n <= (c + 1) * 15; n++) p.push(n);
    p.sort(() => Math.random() - 0.5);
    cols.push(p.slice(0, 5));
  }

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cell = document.createElement('div');
      cell.className = 'bingo-cell';
      if (r === 2 && c === 2) {
        cell.textContent = 'FREE';
        cell.classList.add('marked');
      } else {
        const num = cols[c][r];
        cell.textContent = num;
        cell.dataset.num = num;
        cell.addEventListener('click', () => {
          if (bingoCalled.includes(num)) {
            cell.classList.toggle('marked');
            checkBingo();
          } else {
            toast('Number ' + num + ' not called yet.');
          }
        });
      }
      board.appendChild(cell);
    }
  }
}

function checkBingo() {
  const m = Array.from(document.querySelectorAll('.bingo-cell')).map(c => c.classList.contains('marked'));
  let line = false;
  for (let i = 0; i < 5; i++) {
    if (m[i * 5] && m[i * 5 + 1] && m[i * 5 + 2] && m[i * 5 + 3] && m[i * 5 + 4]) line = true;
    if (m[i] && m[i + 5] && m[i + 10] && m[i + 15] && m[i + 20]) line = true;
  }
  if (line && bingoActive) {
    document.getElementById('bingo-claim-btn').disabled = false;
  }
}

function initKeno() {
  const g = document.getElementById('keno-grid');
  g.innerHTML = '';
  for (let i = 1; i <= 40; i++) {
    const el = document.createElement('div');
    el.className = 'keno-num';
    el.textContent = i;
    el.dataset.num = i;
    el.addEventListener('click', () => {
      document.querySelectorAll('.keno-num').forEach(n => n.classList.remove('hit', 'drawn'));
      if (kenoSel.includes(i)) {
        kenoSel = kenoSel.filter(x => x !== i);
        el.classList.remove('selected');
      } else {
        if (kenoSel.length >= 5) return toast('Max 5 numbers.');
        kenoSel.push(i);
        el.classList.add('selected');
      }
    });
    g.appendChild(el);
  }
}

function bindEvents() {
  document.getElementById('btn-home').addEventListener('click', () => { closeAll(); setNav('nav-games'); });
  document.getElementById('nav-games').addEventListener('click', () => { closeAll(); setNav('nav-games'); });
  document.getElementById('btn-header-wallet').addEventListener('click', openWallet);
  document.getElementById('nav-wallet').addEventListener('click', openWallet);
  document.getElementById('btn-profile-wallet').addEventListener('click', openWallet);
  document.getElementById('nav-account').addEventListener('click', openAccount);

  document.getElementById('close-wallet').addEventListener('click', closeAll);
  document.getElementById('close-account').addEventListener('click', closeAll);
  document.getElementById('close-profile').addEventListener('click', closeAll);
  document.getElementById('close-game').addEventListener('click', closeAll);

  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeAll();
    });
  });

  document.getElementById('btn-refresh').addEventListener('click', () => {
    updateBal();
    toast('Balance refreshed.');
  });

  document.getElementById('wtab-deposit').addEventListener('click', () => switchWTab('deposit'));
  document.getElementById('wtab-withdraw').addEventListener('click', () => switchWTab('withdraw'));
  document.getElementById('wtab-history').addEventListener('click', () => switchWTab('history'));

  document.getElementById('method-telebirr').addEventListener('click', () => {
    selectedDepositMethod = 'Telebirr';
    document.getElementById('deposit-instruction').textContent = 'Send your deposit to the official Telebirr account, then submit the transaction reference below.';
    document.getElementById('deposit-methods-list').style.display = 'none';
    document.getElementById('deposit-method-form').style.
    display = 'block';
  });

  document.getElementById('method-mpesa').addEventListener('click', () => {
    selectedDepositMethod = 'M-Pesa';
    document.getElementById('deposit-instruction').textContent = 'Send your deposit to the official M-Pesa account, then submit the transaction reference below.';
    document.getElementById('deposit-methods-list').style.display = 'none';
    document.getElementById('deposit-method-form').style.display = 'block';
  });

  document.getElementById('btn-back-methods').addEventListener('click', () => {
    document.getElementById('deposit-methods-list').style.display = 'block';
    document.getElementById('deposit-method-form').style.display = 'none';
  });

  document.getElementById('btn-copy-agent').addEventListener('click', () => {
    if (navigator.clipboard) navigator.clipboard.writeText('0997791266').catch(() => {});
    toast('Agent number 0997791266 copied!');
  });

  document.getElementById('auth-tab-login').addEventListener('click', () => {
    document.getElementById('auth-tab-login').classList.add('active');
    document.getElementById('auth-tab-register').classList.remove('active');
    document.getElementById('login-form').style.display = 'block';
    document.getElementById('register-form').style.display = 'none';
  });

  document.getElementById('auth-tab-register').addEventListener('click', () => {
    document.getElementById('auth-tab-register').classList.add('active');
    document.getElementById('auth-tab-login').classList.remove('active');
    document.getElementById('register-form').style.display = 'block';
    document.getElementById('login-form').style.display = 'none';
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('harifbet_user');
    closeAll();
    toast('Logged out on this device.');
  });

  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.getAttribute('data-filter');
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      let count = 0;
      document.querySelectorAll('.game-item').forEach(item => {
        const show = (f === 'all' || item.getAttribute('data-category') === f);
        item.style.display = show ? 'block' : 'none';
        if (show) count++;
      });
      document.getElementById('games-count').textContent = '0' + count + ' GAME' + (count !== 1 ? 'S' : '');
    });
  });

  document.querySelectorAll('.game-item, .room-card').forEach(card => {
    card.addEventListener('click', () => {
      openGame(card.getAttribute('data-game'), card.getAttribute('data-stake'));
    });
  });

  document.querySelectorAll('.quick-bet[data-bet-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-bet-target');
      const val = btn.getAttribute('data-bet-val');
      document.getElementById(targetId).value = val;
    });
  });

  document.getElementById('game-search').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    let count = 0;
    document.querySelectorAll('.game-item').forEach(item => {
      const match = item.getAttribute('data-name').includes(q);
      item.style.display = match ? 'block' : 'none';
      if (match) count++;
    });
    document.getElementById('games-count').textContent = '0' + count + ' GAME' + (count !== 1 ? 'S' : '');
  });

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('login-phone').value.trim();
    currentUser = { name: 'Player_' + phone.slice(-4), phone };
    localStorage.setItem('harifbet_user', JSON.stringify(currentUser));
    closeAll();
    toast('Welcome, ' + currentUser.name + '!');
  });

  document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const phone = document.
    getElementById('reg-phone').value.trim();
    currentUser = { name, phone };
    localStorage.setItem('harifbet_user', JSON.stringify(currentUser));
    closeAll();
    toast('Account created! Welcome, ' + name);
  });

  document.getElementById('deposit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = parseFloat(document.getElementById('dep-amount').value);
    if (isNaN(amt) || amt < 500) return toast('Minimum deposit is 500.00 ETB.');
    e.target.reset();
    document.getElementById('deposit-methods-list').style.display = 'block';
    document.getElementById('deposit-method-form').style.display = 'none';
    toast('Please wait until the agent confirms your deposit.');
  });

  document.getElementById('withdraw-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = parseFloat(document.getElementById('with-amount').value);
    if (isNaN(amt) || amt < 500) return toast('Minimum withdrawal is 500.00 ETB.');
    if (amt > balance) return toast('Insufficient wallet balance.');
    e.target.reset();
    toast('Please wait until the agent confirms your withdrawal.');
  });

  // AVIATOR
  document.getElementById('aviator-action-btn').addEventListener('click', () => {
    const btn = document.getElementById('aviator-action-btn');
    const multEl = document.getElementById('aviator-multiplier');
    const stEl = document.getElementById('aviator-status');

    if (aviatorRunning && !aviatorCashed) {
      aviatorCashed = true;
      const win = aviatorBet * aviatorMult;
      balance += win;
      updateBal();
      stEl.textContent = 'CASHED OUT +' + win.toFixed(2) + ' ETB!';
      btn.textContent = 'CASHED OUT ✓';
      btn.classList.remove('cashout');
      toast('Won ' + win.toFixed(2) + ' ETB!');
      return;
    }

    const bet = parseFloat(document.getElementById('aviator-bet').value);
    if (isNaN(bet) || bet <= 0) return toast('Enter valid bet.');
    if (bet > balance) return toast('Insufficient balance! Deposit at least 500 ETB.');

    balance -= bet;
    updateBal();
    aviatorBet = bet;
    aviatorMult = 1.00;
    aviatorRunning = true;
    aviatorCashed = false;
    aviatorCrash = parseFloat((1.2 + Math.random() * 4.5).toFixed(2));
    stEl.textContent = 'FLYING...';
    btn.textContent = 'CASH OUT (' + bet.toFixed(2) + ' ETB)';
    btn.classList.add('cashout');

    const c = document.getElementById('aviator-canvas');
    const ctx = c.getContext('2d');
    let x = 20;

    function step() {
      if (!aviatorRunning) return;
      aviatorMult += 0.015 + aviatorMult * 0.006;
      x = Math.min(x + 2, c.width - 50);
      multEl.textContent = aviatorMult.toFixed(2) + 'x';
      if (!aviatorCashed) {
        btn.textContent = 'CASH OUT (' + (aviatorBet * aviatorMult).toFixed(2) + ' ETB)';
      }
      drawIdle();
      const y = c.height - 20 - Math.pow((x - 20) / (c.width - 70), 1.3) * (c.height - 65);
      ctx.beginPath();
      ctx.moveTo(20, c.height - 20);
      ctx.lineTo(x, y);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();

      if (aviatorMult >= aviatorCrash) {
        aviatorRunning = false;
        stEl.textContent = 'FLEW AWAY @ ' + aviatorCrash.toFixed(2) + 'x';
        btn.textContent = 'BET & FLY';
        btn.classList.remove('cashout');
        return;
      }
      aviatorAnim = requestAnimationFrame(step);
    }

    aviatorAnim = requestAnimationFrame(step);
  });

  // BINGO
  document.getElementById('btn-bingo-new').addEventListener('click', buildBingoCard);
  document.getElementById('btn-bingo-start').addEventListener('click', () => {
    const bet = parseFloat(document.getElementById('bingo-bet').value);
    if (isNaN(bet) || bet <= 0) return toast('Enter valid stake.');
    if (bet > balance) return toast('Insufficient balance! Deposit at least 500 ETB.');
    balance -= bet;
    updateBal();
    buildBingoCard();
    bingoActive = true;

    const balls = Array.
    from({ length: 75 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    let idx = 0;

    bingoTimer = setInterval(() => {
      if (idx >= balls.length || !bingoActive) {
        clearInterval(bingoTimer);
        return;
      }
      const b = balls[idx++];
      bingoCalled.push(b);
      document.getElementById('bingo-current-ball').textContent = b;
      document.getElementById('bingo-history').textContent = 'Called: ' + bingoCalled.slice(-7).join(' · ');
      const match = document.querySelector('.bingo-cell[data-num="' + b + '"]');
      if (match) {
        match.classList.add('marked');
        checkBingo();
      }
    }, 950);
  });

  document.getElementById('bingo-claim-btn').addEventListener('click', () => {
    if (!bingoActive) return;
    bingoActive = false;
    clearInterval(bingoTimer);
    const win = parseFloat(document.getElementById('bingo-bet').value) * 3;
    balance += win;
    updateBal();
    document.getElementById('bingo-claim-btn').disabled = true;
    toast('BINGO! Won ' + win.toFixed(2) + ' ETB!');
  });

  // KENO
  document.getElementById('btn-keno-clear').addEventListener('click', () => {
    kenoSel = [];
    document.querySelectorAll('.keno-num').forEach(n => n.classList.remove('selected', 'hit', 'drawn'));
    document.getElementById('keno-drawn-display').textContent = 'Drawn: —';
  });

  document.getElementById('btn-keno-play').addEventListener('click', () => {
    if (!kenoSel.length) return toast('Pick 1-5 numbers first.');
    const bet = parseFloat(document.getElementById('keno-bet').value);
    if (isNaN(bet) || bet <= 0) return toast('Enter valid bet.');
    if (bet > balance) return toast('Insufficient balance! Deposit at least 500 ETB.');
    balance -= bet;
    updateBal();

    document.querySelectorAll('.keno-num').forEach(n => n.classList.remove('hit', 'drawn'));
    const drawn = Array.from({ length: 40 }, (_, i) => i + 1).sort(() => Math.random() - 0.5).slice(0, 10);
    let hits = 0;

    drawn.forEach(d => {
      const el = document.querySelector('.keno-num[data-num="' + d + '"]');
      if (kenoSel.includes(d)) {
        hits++;
        el.classList.add('hit');
      } else {
        el.classList.add('drawn');
      }
    });

    document.getElementById('keno-drawn-display').textContent = 'Hits: ' + hits + '/' + kenoSel.length;
    if (hits > 0) {
      const win = bet * (hits * 1.8);
      balance += win;
      updateBal();
      toast('Hit ' + hits + '! Won ' + win.toFixed(2) + ' ETB!');
    } else {
      toast('No hits this draw.');
    }
  });

  // CARDS
  document.getElementById('btn-cards-play').addEventListener('click', () => {
    const bet = parseFloat(document.getElementById('cards-bet').value);
    if (isNaN(bet) || bet <= 0) return toast('Enter valid bet.');
    if (bet > balance) return toast('Insufficient balance! Deposit at least 500 ETB.');
    balance -= bet;
    updateBal();

    const ranks = [['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7], ['8', 8], ['9', 9], ['10', 10], ['J', 11], ['Q', 12], ['K', 13], ['A', 14]];
    const suits = ['♠', '♥', '♦', '♣'];
    const d = ranks[Math.floor(Math.random() * ranks.length)];
    const p = ranks[Math.floor(Math.random() * ranks.length)];
    const ds = suits[Math.floor(Math.random() * suits.length)];
    const ps = suits[Math.floor(Math.random() * suits.length)];

    document.getElementById('dealer-card-box').textContent = d[0] + ds;
    document.getElementById('player-card-box').textContent = p[0] + ps;

    const res = document.getElementById('fastcard-result');
    if (p[1] > d[1]) {
      const win = bet * 2;
      balance += win;
      updateBal();
      res.textContent = 'YOU WIN +' + win.toFixed(2) + ' ETB!';
    } else if (p[1] === d[1]) {
      balance += bet;
      updateBal();
      res.textContent = 'DRAW — Bet Refunded';
    } else {
      res.textContent = 'DEALER WINS';
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  updateBal();
  buildBingoCard();
  initKeno();
  drawIdle();
});