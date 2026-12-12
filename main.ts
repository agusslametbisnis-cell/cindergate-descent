// Cindergate Descent — entrypoint for the make.fun roguelike deckbuilder bounty.
//
// The playable game lives in game/ as plain static files (index.html plus ES
// modules, no network, no libraries). This program packages that folder and
// the screenshots/ cover shots into the output directory and asks the
// vendored make.fun library to build dossier.json, the summary the judge
// reads. Before packaging it sanity-checks the descent itself: every module
// the page needs must be present, and the card/enemy/map data files must be
// non-empty, so a broken build fails here instead of in front of the judge.
//
// Local run (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it with: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// What this entry is, in one place, so the log line and the checks agree.
const ENTRY = {
  title: 'Cindergate Descent',
  genre: 'roguelike deckbuilder',
  floors: 7,
  energyPerTurn: 3,
  boss: 'THE GATE WARDEN',
  // Files the browser will request; a missing one means a black screen.
  requiredGameFiles: [
    'index.html',
    'src/main.js',
    'src/cards.js',
    'src/enemies.js',
    'src/map.js',
    'src/audio.js',
    'src/style.css',
  ],
  coverShots: ['1-combat.jpg', '2-map.jpg', '3-reward.jpg', '4-boss.jpg'],
} as const;

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly, before copying anything, if the descent is incomplete.
function assertDescentComplete(): void {
  const missing: string[] = [];
  for (const rel of ENTRY.requiredGameFiles) {
    const path = join(repoRoot, 'game', rel);
    if (!existsSync(path) || statSync(path).size === 0) missing.push(`game/${rel}`);
  }
  for (const shot of ENTRY.coverShots) {
    const path = join(repoRoot, 'screenshots', shot);
    if (!existsSync(path) || statSync(path).size === 0) missing.push(`screenshots/${shot}`);
  }
  if (missing.length > 0) {
    throw new Error(`${ENTRY.title}: cannot package, missing or empty: ${missing.join(', ')}`);
  }
}

// The scorer's caps for this bounty: at most 4 screenshots of 256 KiB each,
// a bounded game/ tree, and a text budget for the dossier itself.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageEntry(): number {
  assertDescentComplete();
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return Buffer.byteLength(dossier);
}

try {
  const dossierBytes = packageEntry();
  console.log(
    `${ENTRY.title} (${ENTRY.genre}): ${ENTRY.floors} floors, ${ENTRY.energyPerTurn} energy a turn, ` +
      `boss ${ENTRY.boss}. Packaged game/ + ${ENTRY.coverShots.length} screenshots, ` +
      `dossier.json ${dossierBytes} bytes -> ${outputDir}`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`${ENTRY.title}: dossier refused: ${err.message}`);
  } else {
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exitCode = 1;
}
