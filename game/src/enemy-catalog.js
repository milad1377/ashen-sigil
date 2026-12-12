// The tower's inhabitants. Each enemy is drawn as inline SVG from a `shape`
// recipe (body silhouette + palette + eyes), so the game needs no image files.
// `moves` is the intent table the combat engine rolls on each turn:
//   attack {dmg, hits} · block {amount} · buff {strength} · debuff {weak/vulnerable on you}
//   summon is boss-only flavour handled by the engine.

export const ENEMIES = {
  cinder_imp: { name: 'Cinder Imp', hp: [20, 26], shape: 'imp', palette: ['#7a2c1e', '#e0683c', '#ffd9a0'],
    moves: [{ kind: 'attack', dmg: 6, weight: 3 }, { kind: 'attack', dmg: 4, hits: 2, weight: 2 }, { kind: 'buff', strength: 2, weight: 1 }] },
  soot_wraith: { name: 'Soot Wraith', hp: [26, 33], shape: 'wraith', palette: ['#2c2440', '#6a5a9e', '#bfe8ff'],
    moves: [{ kind: 'attack', dmg: 8, weight: 3 }, { kind: 'debuff', weak: 1, weight: 2 }, { kind: 'block', amount: 8, weight: 1 }] },
  ash_hound: { name: 'Ash Hound', hp: [22, 29], shape: 'hound', palette: ['#3a2c28', '#8a6a52', '#ffb35c'],
    moves: [{ kind: 'attack', dmg: 5, hits: 2, weight: 3 }, { kind: 'attack', dmg: 10, weight: 2 }] },
  bell_acolyte: { name: 'Bell Acolyte', hp: [29, 36], shape: 'acolyte', palette: ['#24382e', '#4f8a62', '#ffe9a8'],
    moves: [{ kind: 'attack', dmg: 7, weight: 2 }, { kind: 'block', amount: 10, weight: 2 }, { kind: 'buff', strength: 2, weight: 1 }] },
  magma_golem: { name: 'Magma Golem', hp: [44, 53], shape: 'golem', palette: ['#3a1c14', '#c85a2c', '#ffd93e'],
    moves: [{ kind: 'attack', dmg: 10, weight: 3 }, { kind: 'block', amount: 12, weight: 2 }, { kind: 'attack', dmg: 6, hits: 2, weight: 1 }] },
  mirror_witch: { name: 'Mirror Witch', hp: [34, 41], shape: 'witch', palette: ['#33183e', '#9e4fc8', '#ffd9f2'],
    moves: [{ kind: 'attack', dmg: 9, weight: 2 }, { kind: 'debuff', vulnerable: 2, weight: 2 }, { kind: 'attack', dmg: 5, hits: 3, weight: 1 }] },
  // elites
  furnace_knight: { name: 'Furnace Knight', hp: [66, 75], shape: 'knight', palette: ['#40201a', '#e07840', '#ffe9a8'], elite: true,
    moves: [{ kind: 'attack', dmg: 10, weight: 3 }, { kind: 'attack', dmg: 7, hits: 2, weight: 2 }, { kind: 'buff', strength: 3, weight: 1 }, { kind: 'block', amount: 14, weight: 1 }] },
  grave_bell: { name: 'The Grave Bell', hp: [70, 80], shape: 'bell', palette: ['#2c2c3a', '#8a8ab0', '#bfe8ff'], elite: true,
    moves: [{ kind: 'attack', dmg: 10, weight: 3 }, { kind: 'debuff', weak: 2, weight: 2 }, { kind: 'attack', dmg: 6, hits: 3, weight: 2 }] },
  // the boss at the top of the tower
  ashen_sovereign: { name: 'The Ashen Sovereign', hp: [136, 136], shape: 'sovereign', palette: ['#1c0f26', '#f0681e', '#ffd93e'], boss: true,
    moves: [{ kind: 'attack', dmg: 14, weight: 3 }, { kind: 'attack', dmg: 8, hits: 3, weight: 2 },
      { kind: 'buff', strength: 3, weight: 1 }, { kind: 'block', amount: 18, weight: 1 }, { kind: 'debuff', vulnerable: 2, weight: 1 }] },
};

export const NORMAL_ENCOUNTERS = [
  ['cinder_imp'], ['cinder_imp', 'cinder_imp'], ['ash_hound'], ['soot_wraith'],
  ['cinder_imp', 'ash_hound'], ['bell_acolyte'], ['soot_wraith', 'cinder_imp'],
  ['magma_golem'], ['mirror_witch'], ['ash_hound', 'ash_hound'], ['bell_acolyte', 'cinder_imp'],
];
export const ELITE_ENCOUNTERS = [['furnace_knight'], ['grave_bell'], ['furnace_knight', 'cinder_imp']];
export const BOSS_ENCOUNTER = ['ashen_sovereign'];

/** Human-readable intent, shown above the enemy so turns can be planned. */
export function describeIntent(move, strength = 0) {
  if (!move) return '';
  switch (move.kind) {
    case 'attack': {
      const per = move.dmg + strength;
      return move.hits > 1 ? `⚔️ ${per}×${move.hits}` : `⚔️ ${per}`;
    }
    case 'block': return `🛡️ Block ${move.amount}`;
    case 'buff': return `⬆️ +${move.strength} Strength`;
    case 'debuff': return move.weak ? `🕸️ Weak ${move.weak}` : `👁️ Vulnerable ${move.vulnerable}`;
    default: return '❓';
  }
}

/** Inline SVG portrait for an enemy shape — pure shapes, no image assets. */
export function enemySvg(shape, palette, boss = false) {
  const [dark, mid, glow] = palette;
  const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}"/><circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${glow}" opacity="0.25"/>`;
  const bodies = {
    imp: `<path d="M60 190 Q30 110 62 66 Q100 30 138 66 Q170 110 140 190 Z" fill="${dark}"/>
      <path d="M62 70 L34 26 L82 52 Z M138 70 L166 26 L118 52 Z" fill="${mid}"/>
      <ellipse cx="100" cy="140" rx="34" ry="42" fill="${mid}" opacity="0.75"/>${eye(82, 92)}${eye(118, 92)}
      <path d="M78 122 Q100 138 122 122" stroke="${glow}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    wraith: `<path d="M100 18 Q152 44 148 120 L138 192 L118 164 L100 194 L82 164 L62 192 L52 120 Q48 44 100 18Z" fill="${dark}"/>
      <path d="M100 40 Q134 60 132 118 L126 168 L100 140 L74 168 L68 118 Q66 60 100 40Z" fill="${mid}" opacity="0.55"/>${eye(84, 88, 6)}${eye(116, 88, 6)}
      <ellipse cx="100" cy="124" rx="11" ry="17" fill="#0a0614"/>`,
    hound: `<ellipse cx="100" cy="138" rx="66" ry="44" fill="${dark}"/><circle cx="148" cy="96" r="36" fill="${dark}"/>
      <path d="M126 70 L112 30 L146 56 Z M162 66 L168 24 L182 60 Z" fill="${mid}"/>
      <path d="M168 108 L198 122 L166 132 Z" fill="${mid}"/>${eye(146, 90, 5)}
      <path d="M38 128 Q8 108 16 74" stroke="${mid}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <rect x="56" y="168" width="15" height="26" rx="6" fill="${dark}"/><rect x="126" y="168" width="15" height="26" rx="6" fill="${dark}"/>
      <path d="M70 116 Q100 100 130 118" stroke="${glow}" stroke-width="4" fill="none" opacity="0.8"/>`,
    acolyte: `<path d="M100 30 Q140 60 146 196 L54 196 Q60 60 100 30Z" fill="${dark}"/>
      <circle cx="100" cy="76" r="27" fill="#120a18"/><path d="M72 62 Q100 30 128 62 L118 44 Q100 32 82 44Z" fill="${mid}"/>${eye(90, 78, 4)}${eye(110, 78, 4)}
      <rect x="94" y="108" width="12" height="52" rx="5" fill="${mid}"/><circle cx="100" cy="172" r="17" fill="${glow}"/>
      <path d="M84 172 a16 16 0 0 1 32 0Z" fill="${mid}"/>`,
    golem: `<rect x="42" y="66" width="116" height="112" rx="26" fill="${dark}"/><rect x="66" y="26" width="68" height="54" rx="16" fill="${dark}"/>
      <path d="M42 96 L10 150 L34 162 L54 122Z M158 96 L190 150 L166 162 L146 122Z" fill="${dark}"/>
      <path d="M62 92 L92 122 L78 156 M128 84 L112 120 L140 148" stroke="${mid}" stroke-width="6" fill="none"/>
      <circle cx="100" cy="128" r="17" fill="${glow}"/><circle cx="100" cy="128" r="30" fill="${glow}" opacity="0.25"/>${eye(84, 52, 5)}${eye(116, 52, 5)}`,
    witch: `<path d="M100 56 Q142 92 150 196 L50 196 Q58 92 100 56Z" fill="${dark}"/>
      <path d="M100 6 L138 74 L62 74Z" fill="${mid}"/><ellipse cx="100" cy="76" rx="52" ry="11" fill="${mid}"/>
      <circle cx="100" cy="102" r="24" fill="#1c0f26"/>${eye(91, 100, 4)}${eye(109, 100, 4)}
      <circle cx="152" cy="128" r="19" fill="${glow}" opacity="0.85"/><circle cx="152" cy="128" r="30" fill="${glow}" opacity="0.25"/>`,
    knight: `<path d="M58 196 L64 92 Q100 66 136 92 L142 196Z" fill="${dark}"/>
      <path d="M70 88 L74 34 Q100 18 126 34 L130 88 Q100 102 70 88Z" fill="${mid}"/>
      <rect x="80" y="56" width="40" height="8" rx="4" fill="#120a18"/>${eye(90, 60, 3.5)}${eye(110, 60, 3.5)}
      <path d="M100 18 Q116 -8 140 2 Q118 12 112 30Z" fill="${glow}"/>
      <path d="M142 108 L186 58 L196 66 L156 126Z" fill="#c8ccd8"/><circle cx="100" cy="132" r="16" fill="${glow}"/>`,
    bell: `<path d="M100 22 Q146 40 150 128 L162 164 L38 164 L50 128 Q54 40 100 22Z" fill="${dark}"/>
      <rect x="88" y="4" width="24" height="24" rx="7" fill="${mid}"/><circle cx="100" cy="182" r="15" fill="${mid}"/>
      <path d="M58 140 Q100 122 142 140" stroke="${mid}" stroke-width="7" fill="none"/>${eye(82, 92, 6)}${eye(118, 92, 6)}
      <path d="M76 118 Q100 130 124 118" stroke="${glow}" stroke-width="4" fill="none"/>`,
    sovereign: `<path d="M100 66 Q158 104 168 196 L32 196 Q42 104 100 66Z" fill="${dark}"/>
      <path d="M52 74 L64 22 L86 54 L100 12 L114 54 L136 22 L148 74 Q100 92 52 74Z" fill="${mid}"/>
      <circle cx="100" cy="98" r="30" fill="#120a18"/>${eye(88, 96, 5.5)}${eye(112, 96, 5.5)}
      <circle cx="100" cy="152" r="21" fill="${glow}"/><circle cx="100" cy="152" r="38" fill="${glow}" opacity="0.28"/>
      <path d="M40 130 Q8 112 14 76 M160 130 Q192 112 186 76" stroke="${mid}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  };
  const size = boss ? 280 : 196;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">${bodies[shape] || bodies.imp}</svg>`;
}

/** The sigil-binder: hooded figure with a glowing ember sigil. */
export function playerSvg() {
  return `<svg width="196" height="196" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M100 34 Q146 66 152 196 L48 196 Q54 66 100 34Z" fill="#2e1a3e"/>
    <path d="M100 34 Q146 66 152 196 L128 196 Q124 92 100 56 Q76 92 72 196 L48 196 Q54 66 100 34Z" fill="#452a5c"/>
    <circle cx="100" cy="84" r="27" fill="#140a20"/>
    <circle cx="90" cy="82" r="4.5" fill="#ffd93e"/><circle cx="110" cy="82" r="4.5" fill="#ffd93e"/>
    <circle cx="90" cy="82" r="10" fill="#ffd93e" opacity="0.25"/><circle cx="110" cy="82" r="10" fill="#ffd93e" opacity="0.25"/>
    <path d="M100 118 L118 146 L100 174 L82 146Z" fill="none" stroke="#f0681e" stroke-width="5"/>
    <circle cx="100" cy="146" r="9" fill="#ffb35c"/><circle cx="100" cy="146" r="20" fill="#ffb35c" opacity="0.3"/>
    <path d="M56 140 Q26 128 22 96 M144 140 Q174 128 178 96" stroke="#452a5c" stroke-width="15" fill="none" stroke-linecap="round"/>
  </svg>`;
}
