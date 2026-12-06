// Entry-point packager for EMBER & IVY (Node 22, standard library only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and writes dossier.json.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const srcRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyCleanDir(name: string): void {
  const from = join(srcRoot, name);
  const to = join(outDir, name);
  rmSync(to, { recursive: true, force: true });
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
  }
}

try {
  mkdirSync(outDir, { recursive: true });
  copyCleanDir('game');
  copyCleanDir('screenshots');
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    const tag = err.limit ? ` [${err.limit}]` : '';
    console.error(`Dossier refused${tag}: ${err.message}`);
  } else {
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exit(1);
}
