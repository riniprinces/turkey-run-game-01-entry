// Gobble Dash — the hand-in program for the turkey-run-game-01 entry.
//
// What it does, in three steps:
//   1. Copies the game (game/, plain static files a desktop browser loads
//      offline: game/index.html and its ES modules, no library, no network
//      request) and the screenshots (screenshots/, real renders of the game's
//      own code) from beside this file to /output.
//   2. Writes /output/dossier.json with the vendored make.fun library: the
//      summary the judge reads — the screenshots and a text of the game's source.
//   3. Prints a short manifest so a human running it can see what went in.
//
// Node 22, standard library only. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// To play the game first, serve game/ with any static server and open
// game/index.html in desktop Chrome (for example `npx serve game`).

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The scorer's own caps (reference/gate.json). Only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse: more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes. game/ counts beside
// /output's own 1000-entry cap, its screenshots/ and dossier.json, so the entry
// is kept well inside every one of them.
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  throw new Error(`gobble-dash hand-in: ${message}`);
}

function countEntries(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (name.isDirectory()) {
      const sub = countEntries(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (name.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

function main() {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
  if (!existsSync(shotsDir)) fail('screenshots/ is missing');
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images, need 3 or 4`);

  mkdirSync(out, { recursive: true });
  cpSync(gameDir, join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, DOSSIER_OPTIONS);
  writeFileSync(join(out, 'dossier.json'), dossier);

  const game = countEntries(join(out, 'game'));
  console.log(`game/: ${game.files} files, ${game.bytes} bytes`);
  console.log(`screenshots/: ${shots.sort().join(', ')}`);
  console.log(`dossier.json: ${dossier.length} bytes`);
}

main();
