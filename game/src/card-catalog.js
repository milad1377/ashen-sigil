// The sigil catalog: every card and relic in Ashen Sigil, as data.
// A card's `fx` is a list of effects the combat engine applies in order:
//   dmg (x hits), block, draw, energy, poison, burn, vulnerable, weak,
//   strength, heal, forge, exhaustSelf, aoe (damage to ALL enemies).
// `up` overrides fields for the upgraded (+) version of the card.
// target: 'enemy' needs a clicked enemy, 'self'/'all' play immediately.

export const CARDS = {
  // ---- starter deck ----
  ember_strike: { name: 'Ember Strike', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', icon: '🗡️',
    fx: [{ dmg: 6 }], up: { fx: [{ dmg: 9 }] }, text: 'Deal <b>6</b> damage.', upText: 'Deal <b>9</b> damage.' },
  ash_guard: { name: 'Ash Guard', type: 'skill', rarity: 'starter', cost: 1, target: 'self', icon: '🛡️',
    fx: [{ block: 5 }], up: { fx: [{ block: 8 }] }, text: 'Gain <b>5 Block</b>.', upText: 'Gain <b>8 Block</b>.' },
  kindle_spark: { name: 'Kindle Spark', type: 'skill', rarity: 'starter', cost: 0, target: 'self', icon: '✨',
    fx: [{ forge: 2 }, { exhaustSelf: true }], up: { fx: [{ forge: 3 }, { exhaustSelf: true }] },
    text: 'Gain <b>2 Forge</b>. Exhaust.', upText: 'Gain <b>3 Forge</b>. Exhaust.' },
  // ---- common attacks ----
  cinder_lash: { name: 'Cinder Lash', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', icon: '🔥',
    fx: [{ dmg: 5 }, { burn: 2 }], up: { fx: [{ dmg: 7 }, { burn: 3 }] },
    text: 'Deal <b>5</b> damage. Apply <b>2 Burn</b>.', upText: 'Deal <b>7</b> damage. Apply <b>3 Burn</b>.' },
  twin_fangs: { name: 'Twin Fangs', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', icon: '🦷',
    fx: [{ dmg: 4, hits: 2 }], up: { fx: [{ dmg: 5, hits: 2 }] },
    text: 'Deal <b>4</b> damage twice.', upText: 'Deal <b>5</b> damage twice.' },
  soot_dart: { name: 'Soot Dart', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', icon: '🎯',
    fx: [{ dmg: 3 }, { poison: 2 }], up: { fx: [{ dmg: 4 }, { poison: 3 }] },
    text: 'Deal <b>3</b> damage. Apply <b>2 Poison</b>.', upText: 'Deal <b>4</b> damage. Apply <b>3 Poison</b>.' },
  heavy_brand: { name: 'Heavy Brand', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', icon: '🔨',
    fx: [{ dmg: 14 }], up: { fx: [{ dmg: 19 }] }, text: 'Deal <b>14</b> damage.', upText: 'Deal <b>19</b> damage.' },
  sweeping_coals: { name: 'Sweeping Coals', type: 'attack', rarity: 'common', cost: 1, target: 'all', icon: '🌋',
    fx: [{ aoe: 5 }], up: { fx: [{ aoe: 8 }] }, text: 'Deal <b>5</b> damage to ALL enemies.', upText: 'Deal <b>8</b> damage to ALL enemies.' },
  // ---- common skills ----
  stone_ward: { name: 'Stone Ward', type: 'skill', rarity: 'common', cost: 1, target: 'self', icon: '🧱',
    fx: [{ block: 8 }], up: { fx: [{ block: 11 }] }, text: 'Gain <b>8 Block</b>.', upText: 'Gain <b>11 Block</b>.' },
  smoke_veil: { name: 'Smoke Veil', type: 'skill', rarity: 'common', cost: 1, target: 'self', icon: '🌫️',
    fx: [{ block: 4 }, { draw: 1 }], up: { fx: [{ block: 6 }, { draw: 1 }] },
    text: 'Gain <b>4 Block</b>. Draw <b>1</b> card.', upText: 'Gain <b>6 Block</b>. Draw <b>1</b> card.' },
  hex_mark: { name: 'Hex Mark', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', icon: '👁️',
    fx: [{ vulnerable: 2 }], up: { fx: [{ vulnerable: 3 }] },
    text: 'Apply <b>2 Vulnerable</b>.', upText: 'Apply <b>3 Vulnerable</b>.' },
  sapping_ash: { name: 'Sapping Ash', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', icon: '🕸️',
    fx: [{ weak: 2 }, { block: 3 }], up: { fx: [{ weak: 3 }, { block: 4 }] },
    text: 'Apply <b>2 Weak</b>. Gain <b>3 Block</b>.', upText: 'Apply <b>3 Weak</b>. Gain <b>4 Block</b>.' },
  second_breath: { name: 'Second Breath', type: 'skill', rarity: 'common', cost: 0, target: 'self', icon: '🍃',
    fx: [{ draw: 2 }, { exhaustSelf: true }], up: { fx: [{ draw: 3 }, { exhaustSelf: true }] },
    text: 'Draw <b>2</b> cards. Exhaust.', upText: 'Draw <b>3</b> cards. Exhaust.' },
  // ---- uncommon ----
  venom_sigil: { name: 'Venom Sigil', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', icon: '🧪',
    fx: [{ dmg: 4 }, { poison: 5 }], up: { fx: [{ dmg: 6 }, { poison: 7 }] },
    text: 'Deal <b>4</b> damage. Apply <b>5 Poison</b>.', upText: 'Deal <b>6</b> damage. Apply <b>7 Poison</b>.' },
  pyre_blast: { name: 'Pyre Blast', type: 'attack', rarity: 'uncommon', cost: 2, target: 'all', icon: '💥',
    fx: [{ aoe: 9 }, { burnAll: 2 }], up: { fx: [{ aoe: 12 }, { burnAll: 3 }] },
    text: 'Deal <b>9</b> damage and <b>2 Burn</b> to ALL enemies.', upText: 'Deal <b>12</b> damage and <b>3 Burn</b> to ALL enemies.' },
  iron_oath: { name: 'Iron Oath', type: 'skill', rarity: 'uncommon', cost: 2, target: 'self', icon: '⚔️',
    fx: [{ block: 13 }, { strength: 1 }], up: { fx: [{ block: 16 }, { strength: 2 }] },
    text: 'Gain <b>13 Block</b> and <b>1 Strength</b>.', upText: 'Gain <b>16 Block</b> and <b>2 Strength</b>.' },
  ember_dance: { name: 'Ember Dance', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', icon: '💃',
    fx: [{ energy: 1 }, { draw: 1 }, { forge: 1 }], up: { fx: [{ energy: 1 }, { draw: 2 }, { forge: 1 }] },
    text: 'Gain <b>1 Energy</b>, <b>1 Forge</b>. Draw <b>1</b>.', upText: 'Gain <b>1 Energy</b>, <b>1 Forge</b>. Draw <b>2</b>.' },
  blood_pact: { name: 'Blood Pact', type: 'skill', rarity: 'uncommon', cost: 0, target: 'self', icon: '🩸',
    fx: [{ selfDamage: 3 }, { energy: 2 }, { exhaustSelf: true }], up: { fx: [{ selfDamage: 2 }, { energy: 2 }, { exhaustSelf: true }] },
    text: 'Lose <b>3 HP</b>. Gain <b>2 Energy</b>. Exhaust.', upText: 'Lose <b>2 HP</b>. Gain <b>2 Energy</b>. Exhaust.' },
  mending_coal: { name: 'Mending Coal', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', icon: '❤️‍🔥',
    fx: [{ heal: 6 }, { block: 4 }, { exhaustSelf: true }], up: { fx: [{ heal: 9 }, { block: 6 }, { exhaustSelf: true }] },
    text: 'Heal <b>6 HP</b>. Gain <b>4 Block</b>. Exhaust.', upText: 'Heal <b>9 HP</b>. Gain <b>6 Block</b>. Exhaust.' },
  flame_wall: { name: 'Flame Wall', type: 'power', rarity: 'uncommon', cost: 2, target: 'self', icon: '🧨',
    fx: [{ power: 'flameWall' }], up: { cost: 1, fx: [{ power: 'flameWall' }] },
    text: '<b>Power:</b> whenever you are attacked, apply <b>2 Burn</b> to the attacker.', upText: '<b>Power:</b> whenever you are attacked, apply <b>2 Burn</b> to the attacker.' },
  forge_heart: { name: 'Forge Heart', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', icon: '🫀',
    fx: [{ power: 'forgeHeart' }], up: { cost: 0, fx: [{ power: 'forgeHeart' }] },
    text: '<b>Power:</b> at the start of your turn, gain <b>1 Forge</b>.', upText: '<b>Power:</b> at the start of your turn, gain <b>1 Forge</b>.' },
  // ---- rare ----
  starfall_brand: { name: 'Starfall Brand', type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', icon: '☄️',
    fx: [{ dmg: 26 }, { vulnerable: 2 }], up: { fx: [{ dmg: 34 }, { vulnerable: 3 }] },
    text: 'Deal <b>26</b> damage. Apply <b>2 Vulnerable</b>.', upText: 'Deal <b>34</b> damage. Apply <b>3 Vulnerable</b>.' },
  thousand_cuts: { name: 'Thousand Cuts', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', icon: '🌪️',
    fx: [{ dmg: 3, hits: 5 }], up: { fx: [{ dmg: 4, hits: 5 }] },
    text: 'Deal <b>3</b> damage <b>5</b> times.', upText: 'Deal <b>4</b> damage <b>5</b> times.' },
  phoenix_sigil: { name: 'Phoenix Sigil', type: 'skill', rarity: 'rare', cost: 2, target: 'self', icon: '🦅',
    fx: [{ heal: 12 }, { forge: 5 }, { exhaustSelf: true }], up: { fx: [{ heal: 16 }, { forge: 5 }, { exhaustSelf: true }] },
    text: 'Heal <b>12 HP</b>. Fill the <b>Forge</b>. Exhaust.', upText: 'Heal <b>16 HP</b>. Fill the <b>Forge</b>. Exhaust.' },
  crown_of_cinders: { name: 'Crown of Cinders', type: 'power', rarity: 'rare', cost: 2, target: 'self', icon: '👑',
    fx: [{ power: 'crown' }], up: { cost: 1, fx: [{ power: 'crown' }] },
    text: '<b>Power:</b> gain <b>1 Strength</b> at the start of your turn.', upText: '<b>Power:</b> gain <b>1 Strength</b> at the start of your turn.' },
  doom_bell: { name: 'Doom Bell', type: 'attack', rarity: 'rare', cost: 2, target: 'all', icon: '🔔',
    fx: [{ aoe: 12 }, { vulnerableAll: 2 }, { weakAll: 1 }], up: { fx: [{ aoe: 16 }, { vulnerableAll: 2 }, { weakAll: 2 }] },
    text: 'Deal <b>12</b> damage to ALL. Apply <b>2 Vulnerable</b>, <b>1 Weak</b> to ALL.',
    upText: 'Deal <b>16</b> damage to ALL. Apply <b>2 Vulnerable</b>, <b>2 Weak</b> to ALL.' },
  overcharge: { name: 'Overcharge', type: 'skill', rarity: 'rare', cost: 0, target: 'self', icon: '⚡',
    fx: [{ energy: 3 }, { exhaustSelf: true }], up: { fx: [{ energy: 3 }, { draw: 1 }, { exhaustSelf: true }] },
    text: 'Gain <b>3 Energy</b>. Exhaust.', upText: 'Gain <b>3 Energy</b>. Draw <b>1</b>. Exhaust.' },
};

/** The 10-card deck every run starts with. */
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'cinder_lash', 'kindle_spark',
];

/** Card ids that can appear as rewards / in the shop, by rarity. */
export const REWARD_POOL = {
  common: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'common'),
  uncommon: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'uncommon'),
  rare: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare'),
};

/** Resolve a deck entry {id, upgraded} to its effective card definition. */
export function cardDef(entry) {
  const base = CARDS[entry.id];
  if (!entry.upgraded) return { ...base, id: entry.id, upgraded: false };
  return {
    ...base, ...(base.up || {}), id: entry.id, upgraded: true,
    name: base.name + '+', text: base.upText || base.text,
  };
}

/** Relics: passive treasures with real mechanical hooks in the engine. */
export const RELICS = {
  ember_heart: { name: 'Ember Heart', icon: '❤️', text: 'Start each combat with <b>2 Forge</b> already lit.' },
  basalt_aegis: { name: 'Basalt Aegis', icon: '🛡️', text: 'Start each combat with <b>8 Block</b>.' },
  swift_quill: { name: 'Swift Quill', icon: '🪶', text: 'Draw <b>1 extra card</b> on the first turn of combat.' },
  gilded_tongs: { name: 'Gilded Tongs', icon: '🪙', text: 'Enemies drop <b>50% more gold</b>.' },
  war_drum: { name: 'War Drum', icon: '🥁', text: 'Gain <b>1 extra Energy</b> on the first turn of combat.' },
  thorn_charm: { name: 'Thorn Charm', icon: '🌵', text: 'Attackers take <b>3 damage</b> whenever they hit you.' },
  phoenix_feather: { name: 'Phoenix Feather', icon: '🔥', text: 'Heal <b>6 HP</b> after every won fight.' },
  giant_belt: { name: 'Giant Belt', icon: '🏋️', text: 'Gain <b>+12 Max HP</b> and heal 12 (once, when taken).' },
  whetstone: { name: 'Whetstone', icon: '🪨', text: 'Start each combat with <b>1 Strength</b>.' },
};
export const RELIC_IDS = Object.keys(RELICS);
