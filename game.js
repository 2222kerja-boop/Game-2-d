/* =========================================================
   OUTPOST DEFENSE - 2D CARTOON SURVIVAL ENGINE
   ========================================================= */

const STORAGE_KEY = 'outpost_defense_save_v1';

// Default Game State (Saved in localStorage)
const defaultState = {
  gold: 1228,
  gem: 65,
  energy: 43,
  maxEnergy: 50,
  baseLevel: 6,
  milestone10Claimed: false,
  milestone20Claimed: false,
  upgrades: {
    atk: { level: 2, cost: 1360 },
    aspd: { level: 2, cost: 1360 },
    crit: { level: 2, cost: 1360 }
  },
  weapons: {
    sniper: { name: 'Sniper', icon: '🎯', stars: 3, shards: 0, baseDmg: 28, cooldown: 1.5, color: '#2b8a3e' },
    shotgun: { name: 'Shotgun', icon: '🔫', stars: 3, shards: 0, baseDmg: 14, cooldown: 1.15, color: '#d9480f' },
    rifle: { name: 'Rifle', icon: '🪖', stars: 4, shards: 0, baseDmg: 9, cooldown: 0.42, color: '#1864ab' },
    pistol: { name: 'Pistol', icon: '🖊️', stars: 2, shards: 0, baseDmg: 7, cooldown: 0.65, color: '#495057' }
  },
  shopStock: {
    shardRifleFree: true,
    shardPistolGem: true,
    shardRiflePack: true,
    shardSniperPack: true,
    shardPistolPack: true,
    shardShotgunPack: false // Out of stock demo
  },
  soundOn: true
};

let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...defaultState, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Gagal memuat save:', e);
  }
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Gagal menyimpan save:', e);
  }
}

/* =========================================================
   WEB AUDIO API (SYNTHETIC SOUND EFFECTS)
   ========================================================= */
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function playSound(type) {
  if (!state.soundOn) return;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  if (type === 'shoot') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.start(now);
    osc.stop(now + 0.06);
  } else if (type === 'coin') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1180, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (type === 'levelup') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(554, now + 0.08);
    osc.frequency.setValueAtTime(659, now + 0.16);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

/* =========================================================
   UI & NAVIGATION CONTROLLER
   ========================================================= */
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2000);
}

function updateTopHUD() {
  document.getElementById('hud-gold').textContent = Math.floor(state.gold);
  document.getElementById('hud-gem').textContent = state.gem;
  document.getElementById('hud-energy').textContent = `${state.energy}/${state.maxEnergy}`;
  document.getElementById('btn-sound').textContent = state.soundOn ? '🔊' : '🔇';
}

// Navigation Tabs
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.tab;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.tab-screen').forEach(sec => sec.classList.add('hidden'));
    document.getElementById(targetId).classList.remove('hidden');

    if (targetId === 'tab-battle') {
      resizeCanvas();
    } else if (targetId === 'tab-base') {
      renderBaseUI();
    } else if (targetId === 'tab-shop') {
      renderShopUI();
    }
  });
});

document.getElementById('btn-sound').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  saveState();
  updateTopHUD();
});

document.getElementById('btn-refill-energy').addEventListener('click', () => {
  if (state.energy >= state.maxEnergy) {
    showToast('Energi sudah penuh!');
    return;
  }
  state.energy = Math.min(state.maxEnergy, state.energy + 10);
  playSound('coin');
  saveState();
  updateTopHUD();
  showToast('+10 Energi terisi!');
});

/* =========================================================
   BASE TAB LOGIC (PERMANENT UPGRADES)
   ========================================================= */
function renderBaseUI() {
  const atkLvl = state.upgrades.atk.level;
  const aspdLvl = state.upgrades.aspd.level;
  const critLvl = state.upgrades.crit.level;

  state.baseLevel = Math.floor((atkLvl + aspdLvl + critLvl) / 3) + 4;
  const pct = Math.min(100, (state.baseLevel / 20) * 100);

  document.getElementById('base-milestone-fill').style.width = `${pct}%`;
  const starEl = document.getElementById('base-level-star');
  starEl.style.left = `calc(${pct}% - 12px)`;
  starEl.textContent = state.baseLevel;

  document.getElementById('stat-atk-val').textContent = 2 + atkLvl;
  document.getElementById('stat-aspd-val').textContent = (aspdLvl * 0.1).toFixed(2) + '%';
  document.getElementById('stat-crit-val').textContent = (critLvl * 0.1).toFixed(2) + '%';

  document.getElementById('lbl-atk-lvl').textContent = `Lv.${atkLvl}`;
  document.getElementById('lbl-aspd-lvl').textContent = `Lv.${aspdLvl}`;
  document.getElementById('lbl-crit-lvl').textContent = `Lv.${critLvl}`;

  document.getElementById('btn-buy-atk').textContent = `👑 ${state.upgrades.atk.cost}`;
  document.getElementById('btn-buy-aspd').textContent = `👑 ${state.upgrades.aspd.cost}`;
  document.getElementById('btn-buy-crit').textContent = `👑 ${state.upgrades.crit.cost}`;
}

function buyBaseUpgrade(key, label) {
  const upg = state.upgrades[key];
  if (state.gold < upg.cost) {
    showToast('Gold tidak cukup!');
    return;
  }
  state.gold -= upg.cost;
  upg.level += 1;
  upg.cost = Math.round(upg.cost * 1.25);
  playSound('coin');
  saveState();
  updateTopHUD();
  renderBaseUI();
  showToast(`${label} naik ke Lv.${upg.level}!`);
}

document.getElementById('btn-buy-atk').addEventListener('click', () => buyBaseUpgrade('atk', 'ATK'));
document.getElementById('btn-buy-aspd').addEventListener('click', () => buyBaseUpgrade('aspd', 'Attack Speed'));
document.getElementById('btn-buy-crit').addEventListener('click', () => buyBaseUpgrade('crit', 'Crit Rate'));

document.getElementById('btn-claim-m10').addEventListener('click', () => {
  if (state.baseLevel < 10) {
    showToast('Capai Base Lv.10 untuk klaim!');
    return;
  }
  if (state.milestone10Claimed) {
    showToast('Hadiah Lv.10 sudah diklaim!');
    return;
  }
  state.milestone10Claimed = true;
  state.gold += 1000;
  playSound('coin');
  saveState();
  updateTopHUD();
  showToast('Klaim +1000 Gold berhasil!');
});

document.getElementById('btn-claim-m20').addEventListener('click', () => {
  if (state.baseLevel < 20) {
    showToast('Capai Base Lv.20 untuk Barrier Reinforce!');
    return;
  }
  if (state.milestone20Claimed) {
    showToast('Barrier Reinforce sudah aktif!');
    return;
  }
  state.milestone20Claimed = true;
  battle.maxHp += 300;
  battle.hp = battle.maxHp;
  playSound('levelup');
  saveState();
  showToast('Barrier Reinforce Aktif (+300 Max HP)!');
});

/* =========================================================
   SHOP & GACHA TAB LOGIC
   ========================================================= */
const shardCatalog = [
  { id: 'shardRifleFree', title: 'Rifle Shard', weapon: 'rifle', amount: 1, currency: 'free', price: 0, icon: '🪖' },
  { id: 'shardPistolGem', title: 'Pistol Shard', weapon: 'pistol', amount: 1, currency: 'gem', price: 50, icon: '🖊️' },
  { id: 'shardRiflePack', title: 'Rifle Shard', weapon: 'rifle', amount: 3, currency: 'gem', price: 135, icon: '🪖' },
  { id: 'shardSniperPack', title: 'Sniper Shard', weapon: 'sniper', amount: 1, currency: 'gem', price: 50, icon: '🎯' },
  { id: 'shardPistolPack', title: 'Pistol Shard', weapon: 'pistol', amount: 1, currency: 'gem', price: 50, icon: '🖊️' },
  { id: 'shardShotgunPack', title: 'Shotgun Shard', weapon: 'shotgun', amount: 3, currency: 'gem', price: 135, icon: '🔫' }
];

function renderShopUI() {
  const grid = document.getElementById('shop-shards-grid');
  grid.innerHTML = '';

  shardCatalog.forEach(item => {
    const available = state.shopStock[item.id];
    const card = document.createElement('div');
    card.className = `shop-item-card ${available ? '' : 'sold-out'}`;

    const btnText = !available
      ? 'Out of stock'
      : item.currency === 'free'
      ? '▶ Free'
      : `💎 ${item.price}`;

    card.innerHTML = `
      <div class="item-title">${item.title}</div>
      <div class="item-art">${item.icon}</div>
      <div class="item-amount">x${item.amount}</div>
      <button class="btn-buy">${btnText}</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      if (!available) {
        showToast('Stok habis hari ini!');
        return;
      }
      if (item.currency === 'gem') {
        if (state.gem < item.price) {
          showToast('Gem tidak cukup!');
          return;
        }
        state.gem -= item.price;
      }
      state.shopStock[item.id] = false;
      addWeaponShard(item.weapon, item.amount);
      playSound('coin');
      saveState();
      updateTopHUD();
      renderShopUI();
      showToast(`Dapat +${item.amount} ${item.title}!`);
    });

    grid.appendChild(card);
  });
}

function addWeaponShard(weaponKey, qty) {
  const w = state.weapons[weaponKey];
  w.shards += qty;
  if (w.shards >= 3 && w.stars < 6) {
    w.shards -= 3;
    w.stars += 1;
    w.baseDmg = Math.round(w.baseDmg * 1.2);
  }
}

function openChest(times, gemCost) {
  if (gemCost > 0) {
    if (state.gem < gemCost) {
      showToast('Gem tidak cukup!');
      return;
    }
    state.gem -= gemCost;
  }

  const keys = Object.keys(state.weapons);
  const results = [];

  for (let i = 0; i < times; i++) {
    if (Math.random() < 0.7) {
      const k = keys[Math.floor(Math.random() * keys.length)];
      const amt = Math.random() < 0.3 ? 2 : 1;
      addWeaponShard(k, amt);
      results.push({ icon: state.weapons[k].icon, label: `${state.weapons[k].name} x${amt}` });
    } else {
      const goldAmt = 300;
      state.gold += goldAmt;
      results.push({ icon: '👑', label: `Gold +${goldAmt}` });
    }
  }

  playSound('levelup');
  saveState();
  updateTopHUD();
  renderWeaponDock();

  const resGrid = document.getElementById('gacha-results');
  resGrid.innerHTML = results.map(r => `<div class="gacha-item"><div style="font-size:24px">${r.icon}</div>${r.label}</div>`).join('');
  document.getElementById('modal-gacha').classList.remove('hidden');
}

function closeGachaModal() {
  document.getElementById('modal-gacha').classList.add('hidden');
}

document.getElementById('btn-chest-free').addEventListener('click', () => openChest(1, 0));
document.getElementById('btn-chest-1').addEventListener('click', () => openChest(1, 50));
document.getElementById('btn-chest-10').addEventListener('click', () => openChest(10, 450));

document.getElementById('btn-gold-free').addEventListener('click', () => {
  state.gold += 2000;
  playSound('coin');
  saveState();
  updateTopHUD();
  showToast('+2000 Gold diterima!');
});

document.getElementById('btn-gold-100').addEventListener('click', () => {
  if (state.gem < 100) return showToast('Gem tidak cukup!');
  state.gem -= 100;
  state.gold += 5000;
  playSound('coin');
  saveState();
  updateTopHUD();
  showToast('+5000 Gold dibeli!');
});

document.getElementById('btn-gold-300').addEventListener('click', () => {
  if (state.gem < 300) return showToast('Gem tidak cukup!');
  state.gem -= 300;
  state.gold += 18000;
  playSound('coin');
  saveState();
  updateTopHUD();
  showToast('+18,000 Gold dibeli!');
});

/* =========================================================
   BATTLE ENGINE (CANVAS 2D)
   ========================================================= */
const canvas = document.getElementById('battle-canvas');
const ctx = canvas.getContext('2d');

const battle = {
  paused: false,
  speed: 1,
  wave: 1,
  maxWave: 10,
  kills: 0,
  level: 1,
  exp: 0,
  expNext: 50,
  hp: 500,
  maxHp: 500,
  activeFocus: 'rifle',
  buffs: {
    expMult: 1,
    rifleAspd: 1,
    shotgunAspd: 1,
    sniperDmg: 1,
    critDmg: 1.5,
    allDmg: 1
  },
  enemies: [],
  bullets: [],
  popups: [],
  spawnTimer: 0,
  waveSpawned: 0,
  waveQuota: 12,
  gameOver: false
};

// 5 Weapon Slots in Bottom Dock
const dockSlots = ['sniper', 'shotgun', 'shotgun', 'rifle', 'rifle'];

function renderWeaponDock() {
  const container = document.getElementById('weapon-slots');
  container.innerHTML = '';

  dockSlots.forEach((wKey, idx) => {
    const w = state.weapons[wKey];
    const slot = document.createElement('div');
    slot.className = `w-slot ${battle.activeFocus === wKey ? 'active-focus' : ''}`;
    const starsStr = '★'.repeat(w.stars) + '☆'.repeat(6 - w.stars);

    slot.innerHTML = `
      <div class="w-slot-name">${w.name}</div>
      <div class="w-slot-icon">${w.icon}</div>
      <div class="w-slot-stars">${starsStr}</div>
    `;

    slot.addEventListener('click', () => {
      battle.activeFocus = wKey;
      renderWeaponDock();
      showToast(`Fokus tembakan: ${w.name} (+20% Speed)`);
    });

    container.appendChild(slot);
  });
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resizeCanvas);

// Defenders setup (2 Watchtowers + 2 Barricade Gunners)
const defenders = [
  { id: 'towerTop', xPct: 0.14, yPct: 0.30, weapon: 'sniper', timer: 0, isTower: true },
  { id: 'unitTop', xPct: 0.12, yPct: 0.45, weapon: 'pistol', timer: 0, isTower: false },
  { id: 'unitBot', xPct: 0.12, yPct: 0.54, weapon: 'rifle', timer: 0, isTower: false },
  { id: 'towerBot', xPct: 0.14, yPct: 0.69, weapon: 'shotgun', timer: 0, isTower: true }
];

// Battle Controls
document.getElementById('btn-pause').addEventListener('click', (e) => {
  battle.paused = !battle.paused;
  e.target.textContent = battle.paused ? '▶' : '⏸';
});

document.getElementById('btn-speed').addEventListener('click', (e) => {
  battle.speed = battle.speed === 1 ? 2 : 1;
  e.target.textContent = `⏩ x${battle.speed}`;
  e.target.classList.toggle('active', battle.speed === 2);
});

document.getElementById('btn-restart').addEventListener('click', () => {
  if (state.energy < 5) {
    showToast('Butuh 5 Energi untuk bertempur!');
    return;
  }
  state.energy -= 5;
  saveState();
  updateTopHUD();
  resetBattle();
});

function resetBattle() {
  battle.wave = 1;
  battle.kills = 0;
  battle.level = 1;
  battle.exp = 0;
  battle.expNext = 50;
  battle.maxHp = 500 + (state.baseLevel * 15) + (state.milestone20Claimed ? 300 : 0);
  battle.hp = battle.maxHp;
  battle.enemies = [];
  battle.bullets = [];
  battle.popups = [];
  battle.waveSpawned = 0;
  battle.waveQuota = 12;
  battle.gameOver = false;
  battle.paused = false;
  document.getElementById('btn-restart').classList.add('hidden');
  updateBattleHUD();
}

function updateBattleHUD() {
  document.getElementById('battle-kills').textContent = battle.kills;
  document.getElementById('battle-lvl-text').textContent = `Lv.${battle.level}`;
  const expPct = Math.min(100, (battle.exp / battle.expNext) * 100);
  document.getElementById('battle-exp-fill').style.width = `${expPct}%`;

  const nodes = document.querySelectorAll('#wave-nodes .wave-node');
  nodes.forEach((node, i) => {
    const waveNum = i === 5 ? 10 : i + 1;
    node.classList.remove('done', 'current');
    if (battle.wave > waveNum) node.classList.add('done');
    else if (battle.wave === waveNum) node.classList.add('current');
  });
}

/* =========================================================
   ENHANCEMENT MODAL (LEVEL UP CARDS)
   ========================================================= */
const enhancementPool = [
  { id: 'exp', title: 'EXP Boost', icon: '🟣', desc: 'EXP Gained +10%', purple: true, rec: true, apply: () => { battle.buffs.expMult += 0.10; } },
  { id: 'rifleSpd', title: 'Rifle Attack Speed', icon: '🪖', desc: 'Rifle Attack Speed +15%', apply: () => { battle.buffs.rifleAspd += 0.15; } },
  { id: 'shotgunSpd', title: 'Shotgun Attack Speed', icon: '🔫', desc: 'Shotgun Attack Speed +15%', apply: () => { battle.buffs.shotgunAspd += 0.15; } },
  { id: 'sniperDmg', title: 'Sniper Piercing', icon: '🎯', desc: 'Sniper Damage +25%', apply: () => { battle.buffs.sniperDmg += 0.25; } },
  { id: 'allDmg', title: 'Heavy Ammo', icon: '💥', desc: 'All Gun Damage +15%', apply: () => { battle.buffs.allDmg += 0.15; } },
  { id: 'repair', title: 'Barrier Repair', icon: '🧱', desc: 'Restore +35% Barrier HP', apply: () => { battle.hp = Math.min(battle.maxHp, battle.hp + battle.maxHp * 0.35); } }
];

let currentChoices = [];

function triggerLevelUp() {
  battle.paused = true;
  playSound('levelup');
  rollEnhancementCards();
  document.getElementById('modal-enhancement').classList.remove('hidden');
}

function rollEnhancementCards() {
  const shuffled = [...enhancementPool].sort(() => Math.random() - 0.5);
  currentChoices = shuffled.slice(0, 3);

  const grid = document.getElementById('enhancement-cards');
  grid.innerHTML = '';

  currentChoices.forEach((card, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'enh-card-wrap';
    wrap.innerHTML = `
      <div class="enh-card">
        ${card.rec ? '<div class="enh-recommend">Recommend</div>' : ''}
        <div class="enh-card-header ${card.purple ? 'purple' : ''}">${card.title}</div>
        <div class="enh-icon-box">${card.icon}</div>
        <div class="enh-desc-box ${card.purple ? 'purple' : ''}">${card.desc}</div>
      </div>
      <button class="btn-choose">Choose</button>
    `;

    wrap.querySelector('.btn-choose').addEventListener('click', () => {
      card.apply();
      closeEnhancementModal();
      showToast(`Dipilih: ${card.title}`);
    });

    grid.appendChild(wrap);
  });
}

function closeEnhancementModal() {
  document.getElementById('modal-enhancement').classList.add('hidden');
  battle.paused = false;
}

document.getElementById('btn-reroll').addEventListener('click', () => {
  rollEnhancementCards();
  showToast('Pilihan kartu diacak ulang!');
});

document.getElementById('btn-claim-all').addEventListener('click', () => {
  currentChoices.forEach(c => c.apply());
  closeEnhancementModal();
  showToast('Semua 3 Enhancement diterapkan!');
});

/* =========================================================
   SPAWN & UPDATE LOOP
   ========================================================= */
function spawnEnemy(w, h) {
  const isBoss = battle.wave === 10 && battle.waveSpawned === battle.waveQuota - 1;
  const yMin = h * 0.34;
  const yMax = h * 0.68;
  const y = yMin + Math.random() * (yMax - yMin);

  const baseHp = (22 + battle.wave * 11) * (isBoss ? 12 : 1);
  battle.enemies.push({
    x: w + 20,
    y,
    hp: baseHp,
    maxHp: baseHp,
    speed: isBoss ? 14 : 24 + Math.random() * 10,
    radius: isBoss ? 22 : 12,
    isBoss,
    atkTimer: 0
  });
  battle.waveSpawned++;
}

function spawnDamagePopup(x, y, dmg, isCrit) {
  battle.popups.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y - 10,
    text: Math.round(dmg).toString(),
    isCrit,
    life: 0.65
  });
}

function updateBattle(dt, w, h) {
  if (battle.paused || battle.gameOver) return;

  const step = dt * battle.speed;
  const barricadeX = w * 0.21;

  // 1. Spawn Enemies
  if (battle.waveSpawned < battle.waveQuota) {
    battle.spawnTimer -= step;
    if (battle.spawnTimer <= 0) {
      spawnEnemy(w, h);
      battle.spawnTimer = Math.max(0.28, 0.85 - battle.wave * 0.05);
    }
  } else if (battle.enemies.length === 0) {
    // Advance Wave
    if (battle.wave < battle.maxWave) {
      battle.wave++;
      battle.waveSpawned = 0;
      battle.waveQuota = 12 + battle.wave * 3;
      state.gold += 45 * battle.wave;
      saveState();
      updateTopHUD();
      updateBattleHUD();
      showToast(`Wave ${battle.wave} Dimulai!`);
    } else {
      // Victory!
      battle.gameOver = true;
      state.gold += 500;
      state.gem += 15;
      saveState();
      updateTopHUD();
      document.getElementById('btn-restart').classList.remove('hidden');
      showToast('VICTORY! +500 Gold & +15 Gem!');
    }
  }

  // 2. Defenders Shooting
  const globalAtkBonus = state.upgrades.atk.level * 1.5;
  const globalAspdMult = 1 + state.upgrades.aspd.level * 0.02;
  const critChance = 0.05 + state.upgrades.crit.level * 0.015;

  defenders.forEach(def => {
    if (battle.enemies.length === 0) return;
    const wData = state.weapons[def.weapon];
    let aspdMult = globalAspdMult;
    if (def.weapon === 'rifle') aspdMult *= battle.buffs.rifleAspd;
    if (def.weapon === 'shotgun') aspdMult *= battle.buffs.shotgunAspd;
    if (battle.activeFocus === def.weapon) aspdMult *= 1.2;

    def.timer -= step;
    if (def.timer <= 0) {
      // Find closest enemy
      let target = battle.enemies[0];
      let minDist = Infinity;
      const dxOrigin = w * def.xPct;
      const dyOrigin = h * def.yPct;

      battle.enemies.forEach(en => {
        const d = Math.hypot(en.x - dxOrigin, en.y - dyOrigin);
        if (d < minDist) {
          minDist = d;
          target = en;
        }
      });

      if (target) {
        let dmg = (wData.baseDmg + globalAtkBonus) * battle.buffs.allDmg;
        if (def.weapon === 'sniper') dmg *= battle.buffs.sniperDmg;

        const pellets = def.weapon === 'shotgun' ? 3 : 1;
        for (let p = 0; p < pellets; p++) {
          const spread = (p - (pellets - 1) / 2) * 0.14;
          const angle = Math.atan2(target.y - dyOrigin, target.x - dxOrigin) + spread;
          battle.bullets.push({
            x: dxOrigin + 14,
            y: dyOrigin,
            vx: Math.cos(angle) * 420,
            vy: Math.sin(angle) * 420,
            dmg: pellets > 1 ? dmg * 0.55 : dmg,
            critChance
          });
        }
        playSound('shoot');
        def.timer = wData.cooldown / aspdMult;
      }
    }
  });

  // 3. Update Bullets
  for (let i = battle.bullets.length - 1; i >= 0; i--) {
    const b = battle.bullets[i];
    b.x += b.vx * step;
    b.y += b.vy * step;

    if (b.x > w + 20 || b.y < 0 || b.y > h) {
      battle.bullets.splice(i, 1);
      continue;
    }

    for (let j = battle.enemies.length - 1; j >= 0; j--) {
      const en = battle.enemies[j];
      if (Math.hypot(b.x - en.x, b.y - en.y) < en.radius + 6) {
        const isCrit = Math.random() < b.critChance;
        const finalDmg = isCrit ? b.dmg * battle.buffs.critDmg : b.dmg;
        en.hp -= finalDmg;
        spawnDamagePopup(en.x, en.y, finalDmg, isCrit);
        battle.bullets.splice(i, 1);

        if (en.hp <= 0) {
          battle.enemies.splice(j, 1);
          battle.kills++;
          state.gold += en.isBoss ? 120 : 4;
          battle.exp += (en.isBoss ? 60 : 8) * battle.buffs.expMult;

          if (battle.exp >= battle.expNext) {
            battle.exp -= battle.expNext;
            battle.level++;
            battle.expNext = Math.round(battle.expNext * 1.28);
            triggerLevelUp();
          }
          updateTopHUD();
          updateBattleHUD();
        }
        break;
      }
    }
  }

  // 4. Update Enemies Movement & Barricade Attack
  battle.enemies.forEach(en => {
    if (en.x - en.radius > barricadeX + 8) {
      en.x -= en.speed * step;
    } else {
      en.atkTimer -= step;
      if (en.atkTimer <= 0) {
        battle.hp = Math.max(0, battle.hp - (en.isBoss ? 35 : 8));
        en.atkTimer = 1.0;
        if (battle.hp <= 0 && !battle.gameOver) {
          battle.gameOver = true;
          document.getElementById('btn-restart').classList.remove('hidden');
          showToast('Barikade Hancur! Tap Retry untuk mengulang.');
        }
      }
    }
  });

  // 5. Update Damage Popups
  for (let i = battle.popups.length - 1; i >= 0; i--) {
    const p = battle.popups[i];
    p.y -= 28 * step;
    p.life -= step;
    if (p.life <= 0) battle.popups.splice(i, 1);
  }
}

/* =========================================================
   CARTOON RENDERER (BOLD BLACK OUTLINES)
   ========================================================= */
function drawPineTree(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#18181b';

  // Trunk
  ctx.fillStyle = '#7f4f24';
  ctx.fillRect(-6, 14, 12, 16);
  ctx.strokeRect(-6, 14, 12, 16);

  // Layers
  const tiers = [
    { y: 16, w: 26, h: 24, c: '#386641' },
    { y: 2, w: 21, h: 22, c: '#4c956c' },
    { y: -12, w: 15, h: 20, c: '#6a994e' }
  ];
  tiers.forEach(t => {
    ctx.beginPath();
    ctx.moveTo(0, t.y - t.h);
    ctx.lineTo(-t.w, t.y);
    ctx.lineTo(t.w, t.y);
    ctx.closePath();
    ctx.fillStyle = t.c;
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

function drawWireFence(x1, y1, x2, y2) {
  ctx.save();
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const isHorizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
  const len = isHorizontal ? Math.abs(x2 - x1) : Math.abs(y2 - y1);
  const posts = Math.floor(len / 34);

  for (let i = 0; i <= posts; i++) {
    const px = isHorizontal ? x1 + i * 34 : x1;
    const py = isHorizontal ? y1 : y1 + i * 34;
    ctx.fillStyle = '#7f5539';
    ctx.fillRect(px - 3, py - 12, 6, 20);
    ctx.strokeRect(px - 3, py - 12, 6, 20);
  }
  ctx.restore();
}

function drawBush(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#55a630';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-6, 0, 5, Math.PI, 0);
  ctx.arc(0, -3, 6, Math.PI, 0);
  ctx.arc(6, 0, 5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBattleScene() {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  // Grass Background
  ctx.fillStyle = '#78a346';
  ctx.fillRect(0, 0, w, h);

  // Fences & Bushes
  drawWireFence(w * 0.21, h * 0.22, w, h * 0.22);
  drawWireFence(w * 0.21, h * 0.78, w, h * 0.78);
  drawBush(w * 0.28, h * 0.26);
  drawBush(w * 0.85, h * 0.34);
  drawBush(w * 0.34, h * 0.73);

  // Pine Trees (Top & Bottom)
  drawPineTree(w * 0.08, h * 0.16, 1.1);
  drawPineTree(w * 0.82, h * 0.14, 1.0);
  drawPineTree(w * 0.90, h * 0.17, 1.15);
  drawPineTree(w * 0.25, h * 0.86, 1.1);
  drawPineTree(w * 0.72, h * 0.88, 1.0);
  drawPineTree(w * 0.92, h * 0.86, 1.15);

  // Spiked Wooden Barricade
  const barX = w * 0.20;
  const barTop = h * 0.38;
  const barH = h * 0.24;
  ctx.fillStyle = '#9c6644';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.fillRect(barX, barTop, 12, barH);
  ctx.strokeRect(barX, barTop, 12, barH);

  // Spikes
  for (let sy = barTop + 8; sy < barTop + barH - 6; sy += 16) {
    ctx.beginPath();
    ctx.moveTo(barX + 12, sy - 5);
    ctx.lineTo(barX + 22, sy);
    ctx.lineTo(barX + 12, sy + 5);
    ctx.closePath();
    ctx.fillStyle = '#ddb892';
    ctx.fill();
    ctx.stroke();
  }

  // Barricade HP Bar
  const hpPct = Math.max(0, battle.hp / battle.maxHp);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(barX - 10, barTop - 16, 46, 10);
  ctx.fillStyle = hpPct > 0.35 ? '#74b816' : '#ff6b6b';
  ctx.fillRect(barX - 8, barTop - 14, 42 * hpPct, 6);

  // Draw Defenders (Watchtowers & Gunners)
  defenders.forEach(def => {
    const dx = w * def.xPct;
    const dy = h * def.yPct;

    if (def.isTower) {
      // Wooden Legs
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#8c6239';
      ctx.fillRect(dx - 16, dy + 8, 32, 24);
      ctx.strokeRect(dx - 16, dy + 8, 32, 24);

      // Blue Sandbag Top
      ctx.fillStyle = '#339af0';
      ctx.beginPath();
      ctx.roundRect(dx - 22, dy - 10, 44, 22, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Cartoon Soldier Body
    ctx.fillStyle = '#4dabf7';
    ctx.beginPath();
    ctx.arc(dx, dy - 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffd8a8';
    ctx.beginPath();
    ctx.arc(dx, dy - 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(dx + 2, dy - 20, 2, 4);
    ctx.fillRect(dx + 6, dy - 20, 2, 4);

    // Gun Barrel
    ctx.fillStyle = '#343a40';
    ctx.fillRect(dx + 6, dy - 11, 20, 5);
    ctx.strokeRect(dx + 6, dy - 11, 20, 5);
  });

  // Draw Enemies (Horde)
  battle.enemies.forEach(en => {
    ctx.save();
    ctx.translate(en.x, en.y);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.5;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, en.radius * 0.8, en.radius, en.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = en.isBoss ? '#c92a2a' : '#8d99ae';
    ctx.beginPath();
    ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet / Head
    ctx.fillStyle = en.isBoss ? '#ff8787' : '#a3b18a';
    ctx.beginPath();
    ctx.arc(-2, -en.radius * 0.65, en.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Angry Eyes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-en.radius * 0.45, -en.radius * 0.75, 2.5, 4);
    ctx.fillRect(-en.radius * 0.15, -en.radius * 0.75, 2.5, 4);

    // Wooden Club
    ctx.fillStyle = '#d4a373';
    ctx.beginPath();
    ctx.ellipse(-en.radius * 0.9, 2, 10, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  });

  // Draw Bullets
  battle.bullets.forEach(b => {
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Draw Floating Damage Popups
  battle.popups.forEach(p => {
    ctx.font = p.isCrit ? '900 16px sans-serif' : '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.isCrit ? '#ffd43b' : '#ffffff';
    ctx.fillText(p.text, p.x, p.y);
  });
}

/* =========================================================
   MAIN ANIMATION LOOP
   ========================================================= */
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const rect = canvas.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    updateBattle(dt, rect.width, rect.height);
    drawBattleScene();
  }

  requestAnimationFrame(gameLoop);
}

// Initialize Game
updateTopHUD();
renderWeaponDock();
renderBaseUI();
renderShopUI();
resizeCanvas();
updateBattleHUD();
requestAnimationFrame(gameLoop);
