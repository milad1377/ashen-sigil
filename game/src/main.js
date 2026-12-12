// Ashen Sigil — main controller. Owns the run, switches screens
// (title → tower map → combat / shop / rest / event → reward → win/lose),
// wires mouse + keyboard input, and turns engine events into floating
// damage numbers, shakes, toasts and synthesized sounds.

import { SeededRandom, seedFromUrl } from './seeded-random.js';
import { RELICS, cardDef } from './card-catalog.js';
import {
  newRun, startCombat, encounterFor, playCard, kindleCard, endPlayerTurn,
  fightGold, rollRewardCards, rollRelic, rollShopStock, gainRelic, FORGE_MAX,
} from './combat-engine.js';
import { availableNodeIds } from './run-map.js';
import { topBarHtml, cardHtml, relicCardHtml, enemyHtml, playerHtml, forgeMeterHtml, mapHtml, helpHtml, esc } from './render-ui.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const seed = seedFromUrl();
const run = newRun(seed, new SeededRandom(seed));

let screen = 'title'; // title | map | combat | reward | shop | rest | event | win | lose
let selectedCard = null; // hand index awaiting an enemy target
let kindleArmed = false;
let busy = false; // brief lock while a card flies / enemies act
let pendingReward = null;
let shopStock = null;
let shopMode = 'buy'; // buy | remove
let restMode = 'choose'; // choose | upgrade
let currentEvent = null;
let eventResult = null;
let floorLabel = '';

// ---------- stage scaling + backdrop ----------
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  $('#stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

function buildBackdrop() {
  const rng = new SeededRandom('backdrop-embers');
  let html = '<div class="floor"></div>';
  for (const x of [120, 420, 720, 1020]) html += `<div class="arch" style="left:${x}px"></div>`;
  for (const [x, h] of [[36, 430], [1188, 380], [300, 250], [920, 290]])
    html += `<div class="pillar" style="left:${x}px;height:${h}px"></div>`;
  for (let i = 0; i < 26; i++) {
    const size = rng.nextInt(2, 5);
    html += `<div class="ember" style="left:${rng.nextInt(20, 1240)}px;bottom:${rng.nextInt(120, 300)}px;
      width:${size}px;height:${size}px;animation-duration:${rng.nextInt(5, 11)}s;animation-delay:${-rng.nextInt(0, 10)}s"></div>`;
  }
  $('#backdrop').innerHTML = html;
}

// ---------- generic UI ----------
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function floater(text, anchorEl, color = '#ffd93e', size = 34) {
  if (!anchorEl) return;
  const stage = $('#stage').getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const scale = stage.width / 1280;
  const el = document.createElement('div');
  el.className = 'floatnum';
  el.textContent = text;
  el.style.color = color;
  el.style.fontSize = `${size}px`;
  el.style.left = `${(rect.left + rect.width / 2 - stage.left) / scale - 30 + Math.random() * 36}px`;
  el.style.top = `${(rect.top - stage.top) / scale + 26}px`;
  $('#stage').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/** Turn queued engine events into floaters, shakes, toasts and sounds. */
function drainEvents() {
  const combat = run.combat;
  if (!combat) return;
  for (const ev of combat.events.splice(0)) {
    const enemyEl = ev.uid ? document.querySelector(`[data-enemy-uid="${ev.uid}"]`) : null;
    const playerEl = document.querySelector('[data-player]');
    if (ev.type === 'enemyHit') {
      floater(ev.amount > 0 ? `-${ev.amount}` : 'Blocked', enemyEl,
        ev.poison ? '#8aff7a' : ev.burn ? '#ff9a5c' : '#ffd93e');
      if (enemyEl && ev.amount > 0) { enemyEl.classList.remove('shake'); void enemyEl.offsetWidth; enemyEl.classList.add('shake'); }
      sfx.attack();
    } else if (ev.type === 'playerHit') {
      floater(ev.amount > 0 ? `-${ev.amount}` : 'Blocked', playerEl, ev.amount > 0 ? '#ff7a6b' : '#8fd0ff');
      if (ev.amount > 0) sfx.hurt(); else sfx.block();
    } else if (ev.type === 'block') { floater(`🛡️ +${ev.amount}`, playerEl, '#8fd0ff', 28); sfx.block(); }
    else if (ev.type === 'heal') { floater(`❤️ +${ev.amount}`, playerEl, '#7dff9a', 28); sfx.heal(); }
    else if (ev.type === 'status') { floater(ev.text, enemyEl, '#e8cfa2', 22); }
    else if (ev.type === 'enemyDied') { toast(`💀 ${ev.name} crumbles to ash!`); }
    else if (ev.type === 'forgeReady') { toast(ev.text); sfx.forgeReady(); }
    else if (ev.type === 'forged') { toast(ev.text); sfx.forgeReady(); }
    else if (ev.type === 'kindle') { floater(ev.text, playerEl, '#ffb35c', 24); sfx.kindle(); }
    else if (ev.type === 'shuffle') { toast(ev.text); }
  }
}

function render() {
  $('#topbar').innerHTML = topBarHtml(run, { floorLabel, muted: isMuted() });
  const el = $('#screen');
  el.className = 'screen';
  if (screen === 'title') el.innerHTML = titleHtml();
  else if (screen === 'map') el.innerHTML = mapHtml(run, availableNodeIds(run.map, run.currentNodeId));
  else if (screen === 'combat') el.innerHTML = combatHtml();
  else if (screen === 'reward') el.innerHTML = rewardHtml();
  else if (screen === 'shop') el.innerHTML = shopHtml();
  else if (screen === 'rest') el.innerHTML = restHtml();
  else if (screen === 'event') el.innerHTML = eventHtml();
  else if (screen === 'win' || screen === 'lose') el.innerHTML = endHtml(screen === 'win');
  drainEvents();
}

// ---------- screens ----------
function titleHtml() {
  return `<div id="title-art">🔥</div>
    <div class="gametitle">ASHEN SIGIL</div>
    <div class="gamesub">A roguelike deckbuilder — climb the burnt tower, kindle your sigils,<br>
    and forge the card that kills the Sovereign.</div>
    <div class="panel" style="margin-top:26px">⚒️ <b>The twist:</b> burn cards from your hand to feed the <b>Forge</b> —
    fill it, and your next card's effects <b>double</b>. Every run is seeded: this tower is <b>seed ${esc(seed)}</b>.</div>
    <div class="titlebtns">
      <button class="bigbtn" data-action="start-run">🗼 Begin the Climb</button>
      <button class="bigbtn" data-action="help">📜 How to Play</button>
    </div>`;
}

function combatHtml() {
  const combat = run.combat;
  const targeting = selectedCard !== null && cardDef(combat.hand[selectedCard]).target === 'enemy';
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const spread = alive.length <= 1 ? [820] : alive.length === 2 ? [640, 950] : [540, 780, 1020];
  let aliveIdx = 0;
  const enemies = combat.enemies.map((enemy) => {
    const left = enemy.hp > 0 ? spread[aliveIdx++] : 820;
    return enemyHtml(enemy, { targetable: targeting && enemy.hp > 0, left });
  }).join('');
  const hand = combat.hand.map((entry, i) => {
    const def = cardDef(entry);
    return cardHtml(entry, { index: i, selected: selectedCard === i, playable: def.cost <= combat.energy || kindleArmed });
  }).join('');
  return `<div id="arena">
      <div id="combatlog">${esc(kindleArmed ? '🔥 Kindle: click a card to burn it for +1 Energy, +2 Forge' :
        targeting ? '🎯 Choose an enemy target…' : combat.log)}</div>
      ${playerHtml(run, combat)}${enemies}
    </div>
    <div id="turnlabel">— TURN ${combat.turn} —</div>
    <div id="hud">
      <div class="pile" id="drawpile"><div class="stack">🂠<div class="pcount">${combat.drawPile.length}</div></div><div class="plabel">DRAW PILE</div></div>
      <div id="energyorb"><div><div class="enum">${combat.energy}/${combat.maxEnergy}</div><div class="elabel">ENERGY</div></div></div>
      ${forgeMeterHtml(combat)}
      <div id="hand">${hand}</div>
      <button id="kindlebtn" class="${kindleArmed ? 'armed' : ''}" data-action="kindle">🔥 Kindle a card</button>
      <button class="bigbtn" id="endturn" data-action="end-turn">End Turn ⏭️</button>
      <div class="pile" id="exhaustpile"><div class="stack">♨️<div class="pcount">${combat.exhaustPile.length}</div></div><div class="plabel">EXHAUST</div></div>
      <div class="pile" id="discardpile"><div class="stack">🗑️<div class="pcount">${combat.discardPile.length}</div></div><div class="plabel">DISCARD</div></div>
    </div>`;
}

function rewardHtml() {
  const r = pendingReward;
  return `<h1 class="screen-title">🏆 VICTORY</h1>
    <div class="screen-sub">The ashes settle (+3 HP ember warmth). You take <b style="color:#ffd93e">🪙 ${r.gold} gold</b>${r.relic ? ` and the relic <b style="color:#ffc93e">${RELICS[r.relic].icon} ${RELICS[r.relic].name}</b>` : ''}.</div>
    <div class="screen-sub" style="margin-top:16px">Choose a card for your deck — or skip to keep it lean:</div>
    <div class="cardrow">${r.cards.map((entry, i) => `<div data-reward-index="${i}">${cardHtml(entry)}</div>`).join('')}</div>
    <div class="choicebtns"><button class="bigbtn" data-action="skip-reward">Skip — keep the deck lean</button></div>`;
}

function shopHtml() {
  if (shopMode === 'remove') {
    return `<h1 class="screen-title">🗑️ REMOVE A CARD</h1>
      <div class="screen-sub">Choose a card to remove from your deck forever (🪙 ${shopStock.removalPrice}).</div>
      <div class="deckgrid">${run.deck.map((entry, i) => `<div data-remove-index="${i}">${cardHtml(entry)}</div>`).join('')}</div>
      <div class="choicebtns"><button class="bigbtn" data-action="shop-back">← Back to shop</button></div>`;
  }
  const cardItems = shopStock.cards.map((item, i) =>
    `<div class="shopitem${item.sold ? ' sold' : ''}" data-shop-card="${i}">${cardHtml(item.entry, { price: item.sold ? null : item.price })}</div>`).join('');
  const relicItems = shopStock.relics.map((item, i) =>
    `<div class="shopitem${item.sold ? ' sold' : ''}" data-shop-relic="${i}">${relicCardHtml(item.id, item.sold ? null : item.price)}</div>`).join('');
  return `<h1 class="screen-title">🪙 THE CINDER MARKET</h1>
    <div class="screen-sub">“Sigils for gold, binder. No refunds, no questions.” &nbsp;·&nbsp; You carry <b style="color:#ffd93e">🪙 ${run.gold}</b></div>
    <div class="cardrow">${cardItems}${relicItems}</div>
    <div class="choicebtns">
      <button class="bigbtn" data-action="shop-remove" ${shopStock.removalUsed || run.gold < shopStock.removalPrice ? 'disabled' : ''}>
        🗑️ Remove a card — 🪙 ${shopStock.removalPrice}</button>
      <button class="bigbtn" data-action="leave-shop">Leave the market →</button>
    </div>`;
}

function restHtml() {
  if (restMode === 'upgrade') {
    const upgradable = run.deck.map((entry, i) => ({ entry, i })).filter(({ entry }) => !entry.upgraded);
    return `<h1 class="screen-title">⚒️ FORGE A SIGIL</h1>
      <div class="screen-sub">Choose a card to upgrade permanently (+).</div>
      <div class="deckgrid">${upgradable.map(({ entry, i }) => `<div data-upgrade-index="${i}">${cardHtml(entry)}</div>`).join('')}</div>
      <div class="choicebtns"><button class="bigbtn" data-action="rest-back">← Back</button></div>`;
  }
  const heal = Math.floor(run.maxHp * 0.4);
  return `<h1 class="screen-title">🛏️ A QUIET LANDING</h1>
    <div class="screen-sub">Embers, a stone bench, a moment where nothing is trying to kill you.</div>
    <div class="panel">Rest by the fire to heal, or spend the quiet at the forge, sharpening one sigil forever.</div>
    <div class="choicebtns">
      <button class="bigbtn" data-action="rest-heal">🔥 Rest — heal ${heal} HP</button>
      <button class="bigbtn" data-action="rest-upgrade">⚒️ Forge — upgrade a card</button>
    </div>`;
}

const EVENTS = [
  { title: '🪞 The Mirror of Cinders', text: 'A tall mirror shows you, older and crowned in flame. Your reflection mouths: “Take what is yours.”',
    choices: [
      { label: 'Reach through (lose 8 HP, gain a relic)', apply: () => { run.hp -= 8; const r = rollRelic(run); if (r) gainRelic(run, r); return r ? `The glass bites — but you pull back the ${RELICS[r].icon} ${RELICS[r].name}.` : 'The glass bites. Nothing comes back with your hand.'; } },
      { label: 'Walk away', apply: () => 'Some reflections are best left unanswered.' },
    ] },
  { title: '🕯️ The Candle Shrine', text: 'A thousand candles, each labelled with a name. One label is blank. A stylus waits.',
    choices: [
      { label: 'Write your name (heal 14 HP)', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warmth floods you. Somewhere, a candle steadies.'; } },
      { label: 'Snuff a stranger’s candle (gain 70 gold)', apply: () => { run.gold += 70; return 'The flame dies. Coins spill from the wax, still warm.'; } },
    ] },
  { title: '📚 The Burnt Library', text: 'One book survived the fire, its pages glowing at the edges. It hums when you approach.',
    choices: [
      { label: 'Read it (add a rare card)', apply: () => { const [card] = rollRewardCards(run, true); run.deck.push(card); return `A new sigil burns itself into your deck: ${cardDef(card).name}.`; } },
      { label: 'Burn it for warmth (heal 10, +30 gold)', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 10); run.gold += 30; return 'It burns beautifully. Something inside was made of gold leaf.'; } },
    ] },
  { title: '🎲 The Ash Gambler', text: 'A hooded figure shakes a cup of bone dice. “Double or nothing, binder. The tower loves a wager.”',
    choices: [
      { label: 'Wager 40 gold', apply: () => { if (run.gold < 40) return '“Come back richer,” the gambler laughs.'; run.gold -= 40; if (run.rng.chance(0.55)) { run.gold += 90; return 'The dice land crown-up. You win 90 gold!'; } return 'Ashes. The dice were never fair.'; } },
      { label: 'Decline', apply: () => 'The gambler shrugs and fades into the soot.' },
    ] },
];

function eventHtml() {
  if (eventResult) {
    return `<h1 class="screen-title">${currentEvent.title}</h1>
      <div class="panel">${esc(eventResult)}</div>
      <div class="choicebtns"><button class="bigbtn" data-action="event-done">Climb on →</button></div>`;
  }
  return `<h1 class="screen-title">${currentEvent.title}</h1>
    <div class="panel">${esc(currentEvent.text)}</div>
    <div class="choicebtns">${currentEvent.choices.map((c, i) =>
      `<button class="bigbtn" data-event-choice="${i}">${esc(c.label)}</button>`).join('')}</div>`;
}

function endHtml(won) {
  const s = run.stats;
  const minutes = Math.floor((Date.now() - s.startedAt) / 60000);
  const seconds = Math.floor(((Date.now() - s.startedAt) % 60000) / 1000);
  return `<div id="title-art">${won ? '👑' : '💀'}</div>
    <h1 class="screen-title" style="font-size:54px">${won ? 'THE TOWER IS YOURS' : 'THE ASHES CLAIM YOU'}</h1>
    <div class="screen-sub">${won ? 'The Ashen Sovereign crumbles. Dawn finds a new name on the tower door: yours.'
      : 'Your sigils scatter on the stairs. The tower keeps what it catches — this time.'}</div>
    <div class="statgrid">
      <div><span>Seed</span><b>${esc(seed)}</b></div>
      <div><span>Floors climbed</span><b>${s.floorsClimbed} / 9</b></div>
      <div><span>Turns taken</span><b>${s.turns}</b></div>
      <div><span>Damage dealt</span><b>${s.damageDealt}</b></div>
      <div><span>Cards played</span><b>${s.cardsPlayed}</b></div>
      <div><span>Enemies slain</span><b>${s.kills}</b></div>
      <div><span>Deck size</span><b>${run.deck.length} cards</b></div>
      <div><span>Relics held</span><b>${run.relics.length}</b></div>
      <div><span>Gold</span><b>🪙 ${run.gold}</b></div>
      <div><span>Run time</span><b>${minutes}:${String(seconds).padStart(2, '0')}</b></div>
    </div>
    <div class="choicebtns">
      <button class="bigbtn" data-action="new-run">🔥 New Run (new seed)</button>
      <button class="bigbtn" data-action="retry-seed">↻ Retry seed ${esc(seed)}</button>
    </div>`;
}

// ---------- flow ----------
function goToMap() {
  screen = 'map';
  selectedCard = null;
  kindleArmed = false;
  floorLabel = run.currentNodeId === null ? 'Tower entrance' : `Floor ${run.map.nodes[run.currentNodeId].floor + 1} of 9`;
  render();
}

function enterNode(nodeId) {
  const node = run.map.nodes.find((n) => n.id === nodeId);
  run.currentNodeId = nodeId;
  run.visited.push(nodeId);
  run.stats.floorsClimbed = Math.max(run.stats.floorsClimbed, node.floor + 1);
  floorLabel = `Floor ${node.floor + 1} of 9`;
  sfx.click();
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, encounterFor(run, node.type, node.floor));
    screen = 'combat';
    render();
  } else if (node.type === 'shop') {
    shopStock = rollShopStock(run);
    shopMode = 'buy';
    screen = 'shop';
    render();
  } else if (node.type === 'rest') {
    restMode = 'choose';
    screen = 'rest';
    render();
  } else if (node.type === 'event') {
    currentEvent = run.rng.pick(EVENTS);
    eventResult = null;
    screen = 'event';
    render();
  }
}

function afterCombat() {
  const combat = run.combat;
  const node = run.map.nodes[run.currentNodeId];
  if (!combat.won) {
    screen = 'lose';
    sfx.defeat();
    render();
    return;
  }
  if (node.type === 'boss') {
    screen = 'win';
    sfx.victory();
    render();
    return;
  }
  const gold = fightGold(run, node.type);
  run.gold += gold;
  let relic = null;
  if (node.type === 'elite') {
    relic = rollRelic(run);
    if (relic) gainRelic(run, relic);
  }
  run.hp = Math.min(run.maxHp, run.hp + 3 + (run.relics.includes('phoenix_feather') ? 6 : 0)); // ember warmth
  pendingReward = { gold, relic, cards: rollRewardCards(run, node.type === 'elite') };
  screen = 'reward';
  sfx.victory();
  sfx.coin();
  render();
}

function checkEndSoon() {
  if (run.combat && run.combat.over && !busy) {
    busy = true;
    setTimeout(() => { busy = false; afterCombat(); }, 950);
  }
}

// ---------- combat input ----------
function clickHandCard(index) {
  const combat = run.combat;
  if (!combat || combat.over || busy) return;
  const entry = combat.hand[index];
  if (!entry) return;
  const def = cardDef(entry);
  if (kindleArmed) {
    kindleArmed = false;
    selectedCard = null;
    kindleCard(run, index);
    render();
    return;
  }
  if (def.cost > combat.energy) {
    toast(`Not enough Energy for ${def.name} (costs ${def.cost}) — Kindle a card?`);
    return;
  }
  if (def.target === 'enemy') {
    selectedCard = selectedCard === index ? null : index;
    sfx.click();
    render();
    return;
  }
  playFromHand(index, null);
}

function playFromHand(index, targetUid) {
  const cardEl = document.querySelector(`[data-hand-index="${index}"]`);
  if (cardEl) cardEl.classList.add('flying');
  sfx.cardPlay();
  busy = true;
  selectedCard = null;
  setTimeout(() => {
    busy = false;
    playCard(run, index, targetUid);
    render();
    checkEndSoon();
  }, 190);
}

function clickEnemy(uid) {
  if (selectedCard === null || busy) return;
  playFromHand(selectedCard, uid);
}

function endTurn() {
  const combat = run.combat;
  if (!combat || combat.over || busy) return;
  selectedCard = null;
  kindleArmed = false;
  busy = true;
  sfx.turn();
  endPlayerTurn(run);
  render();
  setTimeout(() => { busy = false; checkEndSoon(); }, 350);
}

// ---------- overlays ----------
function showOverlay(html) { $('#overlay-root').innerHTML = html; }
function closeOverlay() { $('#overlay-root').innerHTML = ''; }
function showDeck() {
  const sorted = [...run.deck].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  showOverlay(`<div class="overlay" data-action="close-overlay"><div class="box" style="width:1080px">
    <h2>🂠 YOUR DECK (${run.deck.length} cards)</h2>
    <div class="deckgrid" style="max-height:520px">${sorted.map((entry) => cardHtml(entry)).join('')}</div>
    <p style="text-align:center;margin-top:14px"><button class="bigbtn" data-action="close-overlay">Close</button></p>
  </div></div>`);
}

// ---------- global input ----------
document.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  const handEl = event.target.closest('[data-hand-index]');
  const enemyEl = event.target.closest('[data-enemy-uid]');
  const nodeEl = event.target.closest('[data-node-id]');
  const rewardEl = event.target.closest('[data-reward-index]');
  const shopCardEl = event.target.closest('[data-shop-card]');
  const shopRelicEl = event.target.closest('[data-shop-relic]');
  const removeEl = event.target.closest('[data-remove-index]');
  const upgradeEl = event.target.closest('[data-upgrade-index]');
  const eventChoiceEl = event.target.closest('[data-event-choice]');

  if (handEl && screen === 'combat') return clickHandCard(Number(handEl.dataset.handIndex));
  if (enemyEl && screen === 'combat') return clickEnemy(Number(enemyEl.dataset.enemyUid));
  if (nodeEl && screen === 'map') {
    const id = Number(nodeEl.dataset.nodeId);
    if (availableNodeIds(run.map, run.currentNodeId).includes(id)) return enterNode(id);
    return;
  }
  if (rewardEl && screen === 'reward') {
    const entry = pendingReward.cards[Number(rewardEl.dataset.rewardIndex)];
    run.deck.push(entry);
    toast(`🂠 ${cardDef(entry).name} added to your deck`);
    sfx.coin();
    return goToMap();
  }
  if (shopCardEl && screen === 'shop' && shopMode === 'buy') {
    const item = shopStock.cards[Number(shopCardEl.dataset.shopCard)];
    if (item.sold) return;
    if (run.gold < item.price) return toast('Not enough gold!');
    run.gold -= item.price;
    item.sold = true;
    run.deck.push(item.entry);
    toast(`🂠 Bought ${cardDef(item.entry).name}`);
    sfx.coin();
    return render();
  }
  if (shopRelicEl && screen === 'shop' && shopMode === 'buy') {
    const item = shopStock.relics[Number(shopRelicEl.dataset.shopRelic)];
    if (item.sold) return;
    if (run.gold < item.price) return toast('Not enough gold!');
    run.gold -= item.price;
    item.sold = true;
    gainRelic(run, item.id);
    toast(`${RELICS[item.id].icon} Relic gained: ${RELICS[item.id].name}`);
    sfx.coin();
    return render();
  }
  if (removeEl && screen === 'shop' && shopMode === 'remove') {
    const [removed] = run.deck.splice(Number(removeEl.dataset.removeIndex), 1);
    run.gold -= shopStock.removalPrice;
    shopStock.removalUsed = true;
    shopMode = 'buy';
    toast(`🗑️ ${cardDef(removed).name} removed from your deck`);
    return render();
  }
  if (upgradeEl && screen === 'rest') {
    const entry = run.deck[Number(upgradeEl.dataset.upgradeIndex)];
    entry.upgraded = true;
    toast(`⚒️ ${cardDef(entry).name} forged!`);
    sfx.forgeReady();
    return goToMap();
  }
  if (eventChoiceEl && screen === 'event' && !eventResult) {
    eventResult = currentEvent.choices[Number(eventChoiceEl.dataset.eventChoice)].apply();
    if (run.hp <= 0) { screen = 'lose'; sfx.defeat(); return render(); }
    sfx.click();
    return render();
  }
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  if (action === 'close-overlay') {
    if (event.target === actionEl || event.target.closest('button')) closeOverlay();
  }
  else if (action === 'help') showOverlay(helpHtml());
  else if (action === 'deck') showDeck();
  else if (action === 'mute') { setMuted(!isMuted()); render(); }
  else if (action === 'start-run') { sfx.click(); goToMap(); }
  else if (action === 'end-turn') endTurn();
  else if (action === 'kindle') { kindleArmed = !kindleArmed; selectedCard = null; sfx.click(); render(); }
  else if (action === 'skip-reward') goToMap();
  else if (action === 'leave-shop') goToMap();
  else if (action === 'shop-remove') { shopMode = 'remove'; render(); }
  else if (action === 'shop-back') { shopMode = 'buy'; render(); }
  else if (action === 'rest-heal') {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.4));
    sfx.heal();
    toast('🔥 You rest. The embers knit your wounds.');
    goToMap();
  }
  else if (action === 'rest-upgrade') { restMode = 'upgrade'; render(); }
  else if (action === 'rest-back') { restMode = 'choose'; render(); }
  else if (action === 'event-done') goToMap();
  else if (action === 'new-run') location.search = `?seed=${Math.floor(Math.random() * 900000) + 100000}`;
  else if (action === 'retry-seed') location.search = `?seed=${encodeURIComponent(seed)}`;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { closeOverlay(); selectedCard = null; kindleArmed = false; if (screen === 'combat') render(); return; }
  if (screen !== 'combat') return;
  if (/^[1-9]$/.test(event.key)) clickHandCard(Number(event.key) - 1);
  else if (event.key === 'e' || event.key === 'E' || event.key === ' ') { event.preventDefault(); endTurn(); }
  else if (event.key === 'k' || event.key === 'K') { kindleArmed = !kindleArmed; selectedCard = null; render(); }
});

// ---------- deterministic screenshot states (?shot=cover|map|shop|boss) ----------
function setupShotState(shot) {
  const entry = (id, upgraded = false) => ({ id, upgraded, uid: Math.floor(Math.random() * 1e9) });
  const climbTo = (floors) => {
    let current = null;
    for (let f = 0; f < floors; f++) {
      const options = availableNodeIds(run.map, current);
      current = options[Math.floor(options.length / 2)];
      run.visited.push(current);
    }
    run.currentNodeId = current;
    run.stats.floorsClimbed = floors;
    floorLabel = `Floor ${floors} of 9`;
  };
  if (shot === 'map') {
    run.hp = 54; run.gold = 132;
    run.relics = ['ember_heart', 'swift_quill'];
    run.deck.push(entry('cinder_lash', true), entry('venom_sigil'), entry('stone_ward'));
    climbTo(3);
    screen = 'map';
  } else if (shot === 'shop') {
    run.hp = 61; run.gold = 214;
    run.relics = ['ember_heart', 'gilded_tongs'];
    run.deck.push(entry('twin_fangs'), entry('hex_mark'), entry('ember_dance'));
    climbTo(4);
    shopStock = {
      cards: [
        { entry: entry('starfall_brand'), price: 118 },
        { entry: entry('flame_wall'), price: 72 },
        { entry: entry('sweeping_coals'), price: 44 },
      ],
      relics: [{ id: 'war_drum', price: 138 }, { id: 'thorn_charm', price: 126 }],
      removalPrice: 75,
    };
    shopMode = 'buy';
    screen = 'shop';
  } else if (shot === 'cover' || shot === 'boss') {
    const boss = shot === 'boss';
    run.hp = boss ? 47 : 58;
    run.maxHp = 82;
    run.gold = boss ? 96 : 132;
    run.relics = boss
      ? ['ember_heart', 'basalt_aegis', 'swift_quill', 'whetstone']
      : ['ember_heart', 'basalt_aegis', 'swift_quill'];
    run.deck.push(entry('cinder_lash', true), entry('venom_sigil'), entry('pyre_blast'), entry('ember_dance'));
    climbTo(boss ? 8 : 3);
    const enemies = boss
      ? encounterFor(run, 'boss', 8)
      : encounterFor(run, 'elite', 3).slice(0, 1).concat(encounterFor(run, 'fight', 3).slice(0, 1));
    if (!boss && enemies.length < 2) enemies.push(...encounterFor(run, 'fight', 3));
    startCombat(run, enemies.slice(0, boss ? 1 : 2));
    const combat = run.combat;
    combat.turn = boss ? 6 : 3;
    combat.hand = boss
      ? [entry('starfall_brand'), entry('thousand_cuts'), entry('iron_oath'), entry('ember_dance'), entry('phoenix_sigil')]
      : [entry('cinder_lash', true), entry('venom_sigil'), entry('stone_ward'), entry('ember_dance'), entry('hex_mark')];
    combat.energy = boss ? 3 : 2;
    combat.forge = boss ? FORGE_MAX : 3;
    combat.playerBlock = boss ? 12 : 8;
    combat.strength = boss ? 2 : 1;
    combat.drawPile = Array.from({ length: 9 }, () => entry('ember_strike'));
    combat.discardPile = Array.from({ length: 6 }, () => entry('ash_guard'));
    combat.exhaustPile = [entry('kindle_spark'), entry('second_breath')];
    const [first, second] = combat.enemies;
    first.hp = Math.floor(first.maxHp * (boss ? 0.62 : 0.68));
    first.status.burn = boss ? 4 : 3;
    first.status.vulnerable = 2;
    first.intent = { kind: 'attack', dmg: boss ? 14 : 12, weight: 1 };
    if (second) {
      second.hp = Math.floor(second.maxHp * 0.85);
      second.status.poison = 4;
      second.block = 6;
      second.intent = { kind: 'attack', dmg: 6, hits: 2, weight: 1 };
    }
    combat.log = boss
      ? '⚒️ Forge full — your next sigil strikes TWICE as hard. End this.'
      : 'Kindle a card to feed the Forge — at 5, your next sigil is FORGED ×2.';
    screen = 'combat';
  }
}

// ---------- boot ----------
buildBackdrop();
fitStage();
const shot = params.get('shot');
if (shot) setupShotState(shot);
render();
