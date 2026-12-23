// Lantern Loop Karts hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the kit's vendored buildDossier, then reads the result
// back and verifies every copied file byte for byte. Deterministic: the
// same repository always produces the same output bytes.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) found.push(relative(root, path));
    }
  };
  walk(root);
  return found;
}

function copyAndVerify(name: string): number {
  const source = join(here, name);
  const target = join(out, name);
  if (!existsSync(source)) throw new Error(`missing ${name}/ beside main.ts`);
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
  const files = listFiles(source);
  for (const rel of files) {
    const a = readFileSync(join(source, rel));
    const b = readFileSync(join(target, rel));
    if (!a.equals(b)) throw new Error(`copy mismatch: ${name}/${rel}`);
  }
  return files.length;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyAndVerify('game');
const shotFiles = copyAndVerify('screenshots');
if (shotFiles < 3 || shotFiles > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shotFiles}`);
}

const dossier = buildDossier(out, caps);
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier);
const readBack = readFileSync(dossierPath);
if (!readBack.equals(Buffer.from(dossier))) {
  throw new Error('dossier.json read-back mismatch');
}
const parsed = JSON.parse(readBack.toString('utf8')) as Record<string, unknown>;
if (!parsed || typeof parsed !== 'object') throw new Error('dossier.json is not an object');

console.log(
  `Lantern Loop Karts: copied ${gameFiles} game files and ${shotFiles} screenshots; ` +
  `dossier.json ${statSync(dossierPath).size} bytes, verified.`,
);
