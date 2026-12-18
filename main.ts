// Lantern Duel hand-in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier.
import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) {
      const sub = countTree(path);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += info.size;
    }
  }
  return { files, bytes };
}

function validateEntry(): void {
  // Fail loudly before copying if the hand-in would break the gate:
  // index.html present, 3-4 screenshots, each at most 256 KiB.
  const index = statSync(join(repoRoot, 'game', 'index.html'));
  if (!index.isFile() || index.size > 1024 * 1024) throw new Error('game/index.html missing or over 1 MiB');
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
  for (const name of shots) {
    const size = statSync(join(repoRoot, 'screenshots', name)).size;
    if (size > 256 * 1024) throw new Error(`screenshot ${name} is ${size} bytes, over 256 KiB`);
  }
}

function main(): void {
  validateEntry();
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(repoRoot, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const game = countTree(join(repoRoot, 'game'));
  const shots = countTree(join(repoRoot, 'screenshots'));
  console.log(`lantern-duel: game ${game.files} files ${game.bytes} bytes; screenshots ${shots.files} files ${shots.bytes} bytes; dossier ${dossier.length} bytes`);
}

main();
