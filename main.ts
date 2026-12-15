// The Twin Glass Conservatory — hand-in program (Node 22, stdlib only).
//
// The game is the static site in game/: open game/index.html in a desktop
// browser and it plays fully offline, with keyboard and mouse. This
// program is only the delivery step: it copies game/ and screenshots/
// into the output directory and writes dossier.json there with the
// vendored make.fun library, so the scorer sees exactly this submission.
//
// Local check:
//   MAKEFUN_OUTPUT_DIR=/tmp/spotdiff-out node main.ts
// In the grading container the output directory defaults to /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Dossier caps for this bounty: up to 160 KiB of text excerpts, at most
// four screenshots of 256 KiB each, and roomy bounds on the game tree.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
console.log(`The Twin Glass Conservatory: dossier.json written to ${outputDir}`);
