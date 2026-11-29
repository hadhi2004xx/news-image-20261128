// news-image-20261128 entrypoint: copies the bundled one-day news image to
// the grader's output directory, after validating it is a well-formed PNG of
// the size the competition allows. Standard library only, no network.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576;
const WANT_W = 1024;
const WANT_H = 1024;

function fail(msg) {
  console.error('news-image-20261128: ' + msg);
  process.exit(1);
}

function findInput() {
  const envDir = process.env.MAKEFUN_INPUT_DIR;
  if (envDir && existsSync(join(envDir, 'entry.png'))) return join(envDir, 'entry.png');
  const here = dirname(fileURLToPath(import.meta.url));
  if (existsSync(join(here, 'entry.png'))) return join(here, 'entry.png');
  if (existsSync('/input/entry.png')) return '/input/entry.png';
  if (existsSync(join(process.cwd(), 'entry.png'))) return join(process.cwd(), 'entry.png');
  return null;
}

function outDir() {
  return process.env.MAKEFUN_OUTPUT_DIR || '/output';
}

const src = findInput();
if (!src) fail('entry.png not found (checked MAKEFUN_INPUT_DIR, script dir, /input, cwd)');
const buf = readFileSync(src);
if (buf.length > MAX_BYTES) fail('entry.png is ' + buf.length + ' bytes, over the 1 MiB limit');
if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
  fail('entry.png is not a PNG (bad signature)');
}
const w = buf.readUInt32BE(16);
const h = buf.readUInt32BE(20);
if (w !== WANT_W || h !== WANT_H) fail('entry.png is ' + w + 'x' + h + ', expected 1024x1024');
// A whole PNG ends with the IEND chunk; a truncated file must not pass.
const tail = buf.subarray(buf.length - 12);
if (tail.readUInt32BE(4) !== 0x49454e44) fail('entry.png has no IEND trailer (truncated file)');

const out = resolve(outDir());
mkdirSync(out, { recursive: true });
copyFileSync(src, join(out, 'entry.png'));
console.log('news-image-20261128: wrote ' + join(out, 'entry.png') + ' (' + buf.length + ' bytes, 1024x1024)');
