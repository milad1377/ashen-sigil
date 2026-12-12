// Rendering helpers: the top bar, cards, fighters and the tower map as HTML.
// Pure string builders — main.js owns state and wires the click handlers.

import { RELICS, cardDef } from './card-catalog.js';
import { describeIntent, enemySvg, playerSvg } from './enemy-catalog.js';
import { NODE_TYPES } from './run-map.js';
import { FORGE_MAX } from './combat-engine.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Persistent HUD: HP, gold, deck size, floor, relics, seed, mute/help. */
export function topBarHtml(run, { floorLabel = '', muted = false } = {}) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text.replace(/<[^>]+>/g, ''))}">${RELICS[id].icon}</div>`).join('');
  return `
    <div class="logo">ASHEN SIGIL<small>ROGUELIKE DECKBUILDER</small></div>
    <div class="stat"><span class="ic">❤️</span>
      <div class="hpbar"><div style="width:${hpPct}%"></div></div>${run.hp}/${run.maxHp}</div>
    <div class="stat"><span class="ic">🪙</span>${run.gold}</div>
    <div class="stat" title="Cards in your deck"><span class="ic">🂠</span>${run.deck.length}</div>
    ${floorLabel ? `<div class="stat"><span class="ic">🗼</span>${esc(floorLabel)}</div>` : ''}
    <div id="relicbar">${relics}</div>
    <div class="spacer"></div>
    <div id="seedlabel">SEED ${esc(run.seed)}</div>
    <button class="tbtn" data-action="deck">Deck</button>
    <button class="tbtn" data-action="help">? Help</button>
    <button class="tbtn" data-action="mute">${muted ? '🔇' : '🔊'}</button>`;
}

/** One playable card: cost gem, name, type, art glyph, rules text, rarity frame. */
export function cardHtml(entry, { index = null, selected = false, playable = true, price = null } = {}) {
  const def = cardDef(entry);
  return `<div class="card rarity-${def.rarity}${selected ? ' selected' : ''}${playable ? '' : ' unplayable'}"
      ${index !== null ? `data-hand-index="${index}"` : ''} title="${esc(def.name)}">
    <div class="cost">${def.cost}</div>
    ${entry.upgraded ? '<div class="upbadge">★+</div>' : ''}
    <div class="cname">${esc(def.name)}</div>
    <div class="ctype ${def.type}">${def.type} · ${def.rarity}</div>
    <div class="cart">${def.icon}</div>
    <div class="ctext">${def.text}</div>
    ${index !== null ? `<div class="keyhint">${index + 1}</div>` : ''}
  </div>${price !== null ? `<div class="pricetag">🪙 ${price}</div>` : ''}`;
}

export function relicCardHtml(id, price = null) {
  const relic = RELICS[id];
  return `<div class="reliccard"><div class="ctype" style="color:#ffc93e">RELIC</div>
    <div class="ric">${relic.icon}</div><div class="rname">${esc(relic.name)}</div>
    <div class="rtext">${relic.text}</div></div>${price !== null ? `<div class="pricetag">🪙 ${price}</div>` : ''}`;
}

function statusChips(status, strength = 0) {
  const chips = [];
  if (strength) chips.push(`<span class="status" style="color:#ffb35c;border-color:#ffb35c">💪 ${strength} Strength</span>`);
  if (status.poison) chips.push(`<span class="status" style="color:#8aff7a;border-color:#8aff7a">🧪 ${status.poison} Poison</span>`);
  if (status.burn) chips.push(`<span class="status" style="color:#ff9a5c;border-color:#ff9a5c">🔥 ${status.burn} Burn</span>`);
  if (status.vulnerable) chips.push(`<span class="status" style="color:#ffd93e;border-color:#ffd93e">👁️ ${status.vulnerable} Vulnerable</span>`);
  if (status.weak) chips.push(`<span class="status" style="color:#b8c8ff;border-color:#b8c8ff">🕸️ ${status.weak} Weak</span>`);
  return chips.join('');
}

/** An enemy on the battlefield: intent bubble, SVG portrait, HP bar, statuses. */
export function enemyHtml(enemy, { targetable = false, left = 0 } = {}) {
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  return `<div class="fighter enemy${enemy.boss ? ' boss' : ''}${targetable ? ' targetable' : ''}${enemy.hp <= 0 ? ' dead' : ''}"
      data-enemy-uid="${enemy.uid}" style="left:${left}px">
    ${enemy.hp > 0 ? `<div class="intent" title="This enemy's next move">${describeIntent(enemy.intent, enemy.strength)}</div>` : ''}
    <div class="sprite">${enemySvg(enemy.shape, enemy.palette, enemy.boss)}</div>
    <div class="fname">${enemy.elite ? '💀 ' : ''}${esc(enemy.name)}</div>
    <div class="fhp"><div style="width:${hpPct}%"></div><span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span></div>
    ${enemy.block > 0 ? `<div><span class="blockchip">🛡️ ${enemy.block} Block</span></div>` : ''}
    <div class="statusrow">${statusChips(enemy.status, enemy.strength)}</div>
  </div>`;
}

/** The sigil-binder, with block and status chips. */
export function playerHtml(run, combat) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  return `<div class="fighter" data-player="1" style="left:88px">
    <div class="sprite">${playerSvg()}</div>
    <div class="fname">Sigil-Binder</div>
    <div class="fhp"><div style="width:${hpPct}%"></div><span>${Math.max(0, run.hp)} / ${run.maxHp}</span></div>
    ${combat.playerBlock > 0 ? `<div><span class="blockchip">🛡️ ${combat.playerBlock} Block</span></div>` : ''}
    <div class="statusrow">${statusChips({ ...combat.playerStatus, poison: 0, burn: 0 }, combat.strength)}</div>
  </div>`;
}

/** The Kindling/Forge meter — the twist, always visible in combat. */
export function forgeMeterHtml(combat) {
  const pips = Array.from({ length: FORGE_MAX }, (_, i) =>
    `<div class="pip${i < combat.forge ? ' on' : ''}"></div>`).join('');
  const ready = combat.forge >= FORGE_MAX;
  return `<div id="forgemeter" class="${ready ? 'ready' : ''}">
    <div class="flabel">⚒️ FORGE ${combat.forge}/${FORGE_MAX}</div>
    <div class="pips">${pips}</div>
    <div class="fhint">${ready ? '<b style="color:#ffd93e">Next card FORGED ×2!</b>' : 'Kindle / exhaust cards to fill'}</div>
  </div>`;
}

/** The branching tower map: SVG paths under clickable room nodes. */
export function mapHtml(run, availableIds) {
  const { nodes } = run.map;
  const visited = new Set(run.visited);
  const available = new Set(availableIds);
  let paths = '';
  for (const node of nodes) {
    for (const nextId of node.next) {
      const next = nodes.find((n) => n.id === nextId);
      const walked = visited.has(node.id) && (visited.has(nextId) || run.currentNodeId === nextId);
      paths += `<line x1="${node.x}" y1="${node.y - 56}" x2="${next.x}" y2="${next.y - 56}"
        stroke="${walked ? '#f09a3e' : 'rgba(200,160,220,0.4)'}" stroke-width="${walked ? 5 : 3}"
        stroke-dasharray="${walked ? 'none' : '7 7'}" stroke-linecap="round"/>`;
    }
  }
  const nodeDivs = nodes.map((node) => {
    const type = NODE_TYPES[node.type];
    const cls = ['mapnode', node.type === 'boss' ? 'boss' : '',
      visited.has(node.id) ? 'done' : '',
      run.currentNodeId === node.id ? 'current' : '',
      available.has(node.id) ? 'available' : ''].join(' ');
    return `<div class="${cls}" data-node-id="${node.id}" style="left:${node.x}px;top:${node.y}px" title="${type.label}">
      ${type.icon}<div class="nlabel">${type.label}</div></div>`;
  }).join('');
  return `<div id="mapwrap">
    <h1 class="screen-title" style="margin-top:14px">🗼 THE BURNT TOWER</h1>
    <div class="screen-sub">Choose your path upward — every road ends at the Sovereign. Glowing rooms are reachable.</div>
    <svg id="mapsvg" width="1280" height="688" viewBox="0 0 1280 688">${paths}</svg>
    ${nodeDivs}
    <div id="maplegend"><b>ROOMS</b><br>⚔️ Fight — gold + a card<br>💀 Elite — relic, if you live<br>🛏️ Rest — heal or upgrade<br>🪙 Shop — spend your gold<br>❓ Event — fate decides<br>👑 Boss — end the run</div>
  </div>`;
}

/** Help / rules overlay, including the Kindling twist. */
export function helpHtml() {
  return `<div class="overlay" data-action="close-overlay"><div class="box">
    <h2>🔥 HOW TO PLAY — ASHEN SIGIL</h2>
    <p>You are a <b>sigil-binder</b> climbing a burnt tower. Each run is a fresh climb up a
    branching map of rooms that always ends at <b>The Ashen Sovereign</b>. Die, and the run ends;
    win, and the tower is yours. Your <b>seed</b> (top bar, or <b>?seed=12345</b> in the URL) rebuilds the exact same tower.</p>
    <p><b>Combat.</b> You have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card to play it —
    attacks then ask you to click an enemy. Keys <b>1–5</b> select cards, <b>E</b> or <b>Space</b> ends your turn.
    The bubble above each enemy is its <b>intent</b>: what it will do next. <b>Block</b> soaks damage and fades each turn.</p>
    <p><b>Statuses.</b> 🧪 <b>Poison</b> and 🔥 <b>Burn</b> tick down HP every turn. 👁️ <b>Vulnerable</b> = +50% damage taken.
    🕸️ <b>Weak</b> = −25% damage dealt. 💪 <b>Strength</b> adds damage to every hit.</p>
    <p><b>⚒️ KINDLING — the twist.</b> Spent sigils are fuel. <b>Exhausting</b> a card adds <b>+1 Forge</b>, and the
    <b>🔥 Kindle</b> button lets you burn any card from your hand for <b>+1 Energy and +2 Forge</b> right now.
    Fill the Forge meter (<b>5</b>) and your next card is <b>FORGED</b>: every number on it <b>doubles</b>.
    A weak hand is never a dead hand — it is firewood.</p>
    <p><b>The climb.</b> After fights, draft <b>1 of 3 cards</b> (or skip). Elites guard <b>relics</b> with permanent
    powers. <b>Rest</b> to heal or upgrade a card (+). Spend gold in the <b>shop</b> — including removing a card
    that no longer earns its place. Thin decks and a hot Forge win towers.</p>
    <p style="text-align:center;margin-top:16px"><button class="bigbtn" data-action="close-overlay">Back to the tower</button></p>
  </div></div>`;
}
