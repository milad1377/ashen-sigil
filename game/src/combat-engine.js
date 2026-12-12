// The rules of Ashen Sigil: run state, combat, the Kindling/Forge twist,
// rewards and shop stock. Rendering lives elsewhere; this module only
// mutates state and queues `events` the UI turns into floating numbers,
// shakes and sounds.

import { CARDS, REWARD_POOL, RELIC_IDS, STARTER_DECK, cardDef } from './card-catalog.js';
import { ENEMIES, NORMAL_ENCOUNTERS, ELITE_ENCOUNTERS, BOSS_ENCOUNTER } from './enemy-catalog.js';
import { buildRunMap } from './run-map.js';

export const FORGE_MAX = 5;
let uidCounter = 1;
const nextUid = () => uidCounter++;

/** A fresh run: 80 HP, starter deck, a seeded tower map, no relics yet. */
export function newRun(seed, rng) {
  return {
    seed, rng,
    hp: 80, maxHp: 80, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false, uid: nextUid() })),
    relics: [],
    map: buildRunMap(rng),
    currentNodeId: null, visited: [],
    combat: null,
    stats: { turns: 0, damageDealt: 0, cardsPlayed: 0, kills: 0, floorsClimbed: 0, startedAt: Date.now() },
  };
}

export const hasRelic = (run, id) => run.relics.includes(id);

export function gainRelic(run, id) {
  if (!hasRelic(run, id)) run.relics.push(id);
  if (id === 'giant_belt') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}

/** Which enemies wait in a room of this type, scaled a little by floor. */
export function encounterFor(run, nodeType, floor) {
  const rng = run.rng;
  let ids;
  if (nodeType === 'boss') ids = BOSS_ENCOUNTER;
  else if (nodeType === 'elite') ids = rng.pick(ELITE_ENCOUNTERS);
  else ids = rng.pick(NORMAL_ENCOUNTERS);
  return ids.map((defId) => spawnEnemy(run, defId, floor));
}

function spawnEnemy(run, defId, floor) {
  const def = ENEMIES[defId];
  const hp = run.rng.nextInt(def.hp[0], def.hp[1]) + (def.boss ? 0 : Math.floor(floor * 1.0));
  return {
    uid: nextUid(), defId, name: def.name, shape: def.shape, palette: def.palette,
    hp, maxHp: hp, block: 0, strength: 0,
    status: { poison: 0, burn: 0, vulnerable: 0, weak: 0 },
    intent: null, elite: !!def.elite, boss: !!def.boss,
  };
}

/** Roll an enemy's next intent from its move table. */
export function rollIntent(run, enemy) {
  const moves = ENEMIES[enemy.defId].moves;
  enemy.intent = run.rng.pickWeighted(moves.map((m) => [m, m.weight]));
  return enemy.intent;
}

/** Begin a fight: shuffle the deck into a draw pile, apply relic openers. */
export function startCombat(run, enemies) {
  const combat = {
    enemies, turn: 0, over: false, won: false,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3, forge: 0,
    playerBlock: 0, strength: 0,
    playerStatus: { vulnerable: 0, weak: 0 },
    powers: [], log: '', events: [],
  };
  run.combat = combat;
  if (hasRelic(run, 'ember_heart')) combat.forge = 2;
  if (hasRelic(run, 'basalt_aegis')) combat.playerBlock = 8;
  if (hasRelic(run, 'whetstone')) combat.strength = 1;
  for (const enemy of enemies) rollIntent(run, enemy);
  startPlayerTurn(run, true);
  combat.log = enemies.some((e) => e.boss)
    ? 'The Ashen Sovereign rises from its throne of cinders…'
    : 'Ember sigils flare in your hand. Choose your first card.';
  return combat;
}

function emit(combat, event) { combat.events.push(event); }

export function gainForge(run, amount) {
  const combat = run.combat;
  const before = combat.forge;
  combat.forge = Math.min(FORGE_MAX, combat.forge + amount);
  if (before < FORGE_MAX && combat.forge >= FORGE_MAX) {
    emit(combat, { type: 'forgeReady', text: '🔥 FORGE FULL — next card is FORGED (×2)!' });
  }
}

/** Draw cards, reshuffling the discard pile into the deck when it runs out. */
export function drawCards(run, count) {
  const combat = run.combat;
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      emit(combat, { type: 'shuffle', text: '♻️ Discard shuffled into deck' });
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

export function startPlayerTurn(run, firstTurn = false) {
  const combat = run.combat;
  combat.turn += 1;
  run.stats.turns += 1;
  if (!firstTurn) combat.playerBlock = 0;
  combat.energy = combat.maxEnergy + (firstTurn && hasRelic(run, 'war_drum') ? 1 : 0);
  if (combat.powers.includes('forgeHeart') && !firstTurn) gainForge(run, 1);
  if (combat.powers.includes('crown') && !firstTurn) combat.strength += 1;
  drawCards(run, 5 + (firstTurn && hasRelic(run, 'swift_quill') ? 1 : 0));
}

/**
 * Damage after Strength / Weak / Vulnerable, soaked by Block.
 * Returns HP actually lost. `target` is an enemy or the string 'player'.
 */
export function dealDamage(run, target, base, { fromPlayer = true } = {}) {
  const combat = run.combat;
  let amount = base;
  if (fromPlayer) {
    amount += combat.strength;
    if (combat.playerStatus.weak > 0) amount = Math.floor(amount * 0.75);
  }
  if (target === 'player') {
    if (combat.playerStatus.vulnerable > 0) amount = Math.floor(amount * 1.5);
    const blocked = Math.min(combat.playerBlock, amount);
    combat.playerBlock -= blocked;
    const lost = Math.max(0, amount - blocked);
    run.hp -= lost;
    emit(combat, { type: 'playerHit', amount: lost, blocked });
    return lost;
  }
  if (target.status.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const lost = Math.max(0, amount - blocked);
  target.hp -= lost;
  if (fromPlayer) run.stats.damageDealt += lost;
  emit(combat, { type: 'enemyHit', uid: target.uid, amount: lost, blocked });
  if (target.hp <= 0 && !target.countedDead) {
    target.countedDead = true;
    run.stats.kills += 1;
    emit(combat, { type: 'enemyDied', uid: target.uid, name: target.name });
  }
  return lost;
}

const livingEnemies = (combat) => combat.enemies.filter((e) => e.hp > 0);

/** Apply one card effect. `mult` is 2 for a FORGED card, else 1. */
function applyEffect(run, fx, target, mult) {
  const combat = run.combat;
  const n = (v) => v * mult;
  if (fx.dmg) for (let i = 0; i < (fx.hits || 1); i++) if (target.hp > 0) dealDamage(run, target, n(fx.dmg));
  if (fx.aoe) for (const e of livingEnemies(combat)) dealDamage(run, e, n(fx.aoe));
  if (fx.block) { combat.playerBlock += n(fx.block); emit(combat, { type: 'block', amount: n(fx.block) }); }
  if (fx.draw) drawCards(run, n(fx.draw));
  if (fx.energy) combat.energy += n(fx.energy);
  if (fx.forge) gainForge(run, n(fx.forge));
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + n(fx.heal)); emit(combat, { type: 'heal', amount: n(fx.heal) }); }
  if (fx.selfDamage) { run.hp -= fx.selfDamage; emit(combat, { type: 'playerHit', amount: fx.selfDamage, blocked: 0 }); }
  if (fx.strength) combat.strength += n(fx.strength);
  if (fx.power && !combat.powers.includes(fx.power)) combat.powers.push(fx.power);
  if (fx.poison && target) { target.status.poison += n(fx.poison); emit(combat, { type: 'status', uid: target.uid, text: `🧪 +${n(fx.poison)} Poison` }); }
  if (fx.burn && target) { target.status.burn += n(fx.burn); emit(combat, { type: 'status', uid: target.uid, text: `🔥 +${n(fx.burn)} Burn` }); }
  if (fx.vulnerable && target) { target.status.vulnerable += n(fx.vulnerable); emit(combat, { type: 'status', uid: target.uid, text: `👁️ +${n(fx.vulnerable)} Vulnerable` }); }
  if (fx.weak && target) { target.status.weak += n(fx.weak); emit(combat, { type: 'status', uid: target.uid, text: `🕸️ +${n(fx.weak)} Weak` }); }
  if (fx.burnAll) for (const e of livingEnemies(combat)) e.status.burn += n(fx.burnAll);
  if (fx.vulnerableAll) for (const e of livingEnemies(combat)) e.status.vulnerable += n(fx.vulnerableAll);
  if (fx.weakAll) for (const e of livingEnemies(combat)) e.status.weak += n(fx.weakAll);
}

/**
 * Play a card from hand. THE TWIST: if the Forge meter is full (5), the card
 * is FORGED — every number on it doubles — and the meter empties.
 * Exhausting a card feeds the Forge (+1), so spent sigils become fuel.
 */
export function playCard(run, handIndex, targetUid = null) {
  const combat = run.combat;
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return false;
  const def = cardDef(entry);
  if (def.cost > combat.energy) return false;
  const target = targetUid ? combat.enemies.find((e) => e.uid === targetUid) : livingEnemies(combat)[0];
  if (def.target === 'enemy' && (!target || target.hp <= 0)) return false;

  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  run.stats.cardsPlayed += 1;
  const forged = combat.forge >= FORGE_MAX;
  if (forged) {
    combat.forge = 0;
    emit(combat, { type: 'forged', text: `⚒️ ${def.name} FORGED — effects doubled!` });
  }
  for (const fx of def.fx) applyEffect(run, fx, target, forged ? 2 : 1);
  if (forged && def.type === 'power') combat.strength += 1;

  if (def.fx.some((fx) => fx.exhaustSelf) || def.type === 'power') {
    combat.exhaustPile.push(entry);
    gainForge(run, 1); // spent sigils feed the Forge
  } else {
    combat.discardPile.push(entry);
  }
  combat.log = `${forged ? '⚒️ FORGED ' : ''}${def.name} ${def.target === 'enemy' && target ? `→ ${target.name}` : 'played'}.`;
  checkCombatEnd(run);
  return true;
}

/**
 * KINDLE: burn a card straight out of your hand. It is exhausted for the
 * rest of the fight, but its embers give +1 Energy now and +2 Forge —
 * sometimes the best use of a sigil is as firewood.
 */
export function kindleCard(run, handIndex) {
  const combat = run.combat;
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return false;
  combat.hand.splice(handIndex, 1);
  combat.exhaustPile.push(entry);
  combat.energy += 1;
  gainForge(run, 2);
  combat.log = `🔥 Kindled ${cardDef(entry).name}: +1 Energy, +2 Forge.`;
  emit(combat, { type: 'kindle', text: '🔥 +1 Energy · +2 Forge' });
  return true;
}

function tickStatuses(run, enemy) {
  const combat = run.combat;
  if (enemy.status.poison > 0 && enemy.hp > 0) {
    enemy.hp -= enemy.status.poison;
    run.stats.damageDealt += enemy.status.poison;
    emit(combat, { type: 'enemyHit', uid: enemy.uid, amount: enemy.status.poison, blocked: 0, poison: true });
    enemy.status.poison = Math.max(0, enemy.status.poison - 1);
  }
  if (enemy.status.burn > 0 && enemy.hp > 0) {
    enemy.hp -= enemy.status.burn;
    run.stats.damageDealt += enemy.status.burn;
    emit(combat, { type: 'enemyHit', uid: enemy.uid, amount: enemy.status.burn, blocked: 0, burn: true });
    enemy.status.burn = Math.max(0, enemy.status.burn - 1);
  }
  if (enemy.hp <= 0 && !enemy.countedDead) {
    enemy.countedDead = true;
    run.stats.kills += 1;
    emit(combat, { type: 'enemyDied', uid: enemy.uid, name: enemy.name });
  }
}

/** End the player's turn: discard hand, enemies act on their intents. */
export function endPlayerTurn(run) {
  const combat = run.combat;
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of livingEnemies(combat)) {
    tickStatuses(run, enemy);
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    const move = enemy.intent;
    if (move.kind === 'attack') {
      const perHit = Math.max(0, move.dmg + enemy.strength);
      const weakened = enemy.status.weak > 0 ? Math.floor(perHit * 0.75) : perHit;
      for (let i = 0; i < (move.hits || 1); i++) {
        dealDamage(run, 'player', weakened, { fromPlayer: false });
        if (hasRelic(run, 'thorn_charm')) dealDamage(run, enemy, 3, { fromPlayer: false });
        if (combat.powers.includes('flameWall')) enemy.status.burn += 2;
        if (run.hp <= 0) break;
      }
      combat.log = `${enemy.name} attacks for ${weakened}${move.hits > 1 ? `×${move.hits}` : ''}!`;
    } else if (move.kind === 'block') {
      enemy.block += move.amount;
      combat.log = `${enemy.name} raises a guard (+${move.amount} Block).`;
    } else if (move.kind === 'buff') {
      enemy.strength += move.strength;
      combat.log = `${enemy.name} grows stronger (+${move.strength} Strength).`;
    } else if (move.kind === 'debuff') {
      if (move.weak) combat.playerStatus.weak += move.weak;
      if (move.vulnerable) combat.playerStatus.vulnerable += move.vulnerable;
      combat.log = `${enemy.name} curses you!`;
    }
    if (run.hp <= 0) break;
  }
  // statuses count down at the end of the round
  for (const enemy of combat.enemies) {
    enemy.status.vulnerable = Math.max(0, enemy.status.vulnerable - 1);
    enemy.status.weak = Math.max(0, enemy.status.weak - 1);
    if (enemy.hp > 0) rollIntent(run, enemy);
  }
  combat.playerStatus.vulnerable = Math.max(0, combat.playerStatus.vulnerable - 1);
  combat.playerStatus.weak = Math.max(0, combat.playerStatus.weak - 1);
  if (!checkCombatEnd(run)) startPlayerTurn(run);
}

export function checkCombatEnd(run) {
  const combat = run.combat;
  if (run.hp <= 0) { combat.over = true; combat.won = false; return true; }
  if (livingEnemies(combat).length === 0) { combat.over = true; combat.won = true; return true; }
  return false;
}

/** Gold for winning a fight (elites and the boss pay far better). */
export function fightGold(run, nodeType) {
  let gold = nodeType === 'boss' ? 120 : nodeType === 'elite' ? run.rng.nextInt(38, 55) : run.rng.nextInt(14, 26);
  if (hasRelic(run, 'gilded_tongs')) gold = Math.floor(gold * 1.5);
  return gold;
}

/** Three reward cards to choose from, rarity-weighted (elites skew rarer). */
export function rollRewardCards(run, elite = false) {
  const weights = elite ? [['common', 30], ['uncommon', 45], ['rare', 25]] : [['common', 58], ['uncommon', 32], ['rare', 10]];
  const picked = [];
  let guard = 0;
  while (picked.length < 3 && guard++ < 60) {
    const rarity = run.rng.pickWeighted(weights);
    const id = run.rng.pick(REWARD_POOL[rarity]);
    if (!picked.includes(id)) picked.push(id);
  }
  return picked.map((id) => ({ id, upgraded: false, uid: nextUid() }));
}

/** A relic the player does not own yet (or null when they own them all). */
export function rollRelic(run) {
  const unowned = RELIC_IDS.filter((id) => !hasRelic(run, id));
  return unowned.length ? run.rng.pick(unowned) : null;
}

/** Shop stock: 3 cards, 2 relics, and a card-removal service. */
export function rollShopStock(run) {
  const cards = rollRewardCards(run).map((entry) => ({
    entry, price: { common: 45, uncommon: 72, rare: 118 }[CARDS[entry.id].rarity] + run.rng.nextInt(-6, 8),
  }));
  const relics = [];
  let guard = 0;
  while (relics.length < 2 && guard++ < 40) {
    const id = rollRelic(run);
    if (id && !relics.some((r) => r.id === id)) relics.push({ id, price: run.rng.nextInt(120, 165) });
  }
  return { cards, relics, removalPrice: 75 };
}

export { cardDef };
