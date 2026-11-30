// Ember Clash — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// summary the judge reads. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice in the grader and both runs must write the same
// bytes, so it does nothing time- or environment-dependent: plain copies and
// the dossier the library writes from them.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier's bytes; the rest
// refuse an entry the scorer would refuse anyway (too many or too large
// screenshots, too many files or bytes under game/, or a path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the copied tree, one line each,
 * where buildDossier itself stops at the first: a cap with the path over it,
 * or another rule a file breaks. This only reads directory listings and each
 * screenshot's first 8 bytes, so a local run shows the whole story at once.
 */
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  const walk = (root: string): { files: { path: string; bytes: number }[]; entries: number } => {
    const files: { path: string; bytes: number }[] = [];
    let entries = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? root : join(root, rel);
      let listing;
      try {
        listing = readdirSync(abs, { withFileTypes: true });
      } catch {
        found.push(`dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        entries += 1;
        if (Buffer.byteLength(path) > 1000) {
          found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max 1,000)`);
        }
        const st = lstatSync(join(root, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
    return { files, entries };
  };

  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const { files, entries } = walk(gameDir);
    if (entries > 993) found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max 993)`);
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > 50331648) found.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max 50,331,648)`);
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > 1048576) found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max 1,048,576)`);
  }

  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max 4): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max 262,144)`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
