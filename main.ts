// Ashen Sigil — entry program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html + ES modules,
// no build step, no network). This program hands it in: it copies game/ and
// screenshots/ next to itself into the output directory ($MAKEFUN_OUTPUT_DIR,
// or /output in the grader) and writes dossier.json there with the vendored
// make.fun library — the summary the judge reads.
//
// Screenshots are binary, so the GitHub copy of this repo cannot carry them;
// they are also embedded base64 in vendor/screenshots.json and decoded here
// whenever screenshots/ is missing or empty, making the output (and the
// dossier) byte-identical either way. File modes are normalised
// (0644 files / 0755 directories) for the same reason.
//
//   node serve.ts                                  # play locally
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

const shotsOut = join(out, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsHere = join(here, 'screenshots');
const localShots = existsSync(shotsHere)
  ? readdirSync(shotsHere).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (localShots.length > 0) {
  for (const name of localShots) cpSync(join(shotsHere, name), join(shotsOut, name));
} else {
  const embedded = JSON.parse(readFileSync(join(here, 'vendor', 'screenshots.json'), 'utf8')) as Record<string, string>;
  for (const name of Object.keys(embedded).sort()) {
    writeFileSync(join(shotsOut, name), Buffer.from(embedded[name]!, 'base64'));
  }
}

/** Normalise modes recursively so two runs produce identical trees. */
function normaliseModes(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) normaliseModes(path);
    else chmodSync(path, 0o644);
  }
}
normaliseModes(join(out, 'game'));
normaliseModes(shotsOut);

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  chmodSync(join(out, 'dossier.json'), 0o644);
  console.log(`Ashen Sigil handed in: game/ + ${readdirSync(shotsOut).length} screenshots + dossier.json -> ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
