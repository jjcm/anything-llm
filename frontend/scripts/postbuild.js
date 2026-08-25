import { renameSync, readdirSync, readFileSync, writeFileSync, statSync } from 'fs';
import { gzipSync, brotliCompressSync, constants as zlibConstants } from 'zlib';
import { fileURLToPath } from 'url';
import path from 'path';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log(`Running frontend post build script...`)
renameSync(path.resolve(__dirname, '../dist/index.html'), path.resolve(__dirname, '../dist/_index.html'));
console.log(`index.html renamed to _index.html so SSR of the index page can be assumed.`);

// Pre-generate gzip and brotli siblings for text assets so the server can
// serve them to clients that accept those encodings without compressing on
// the fly per-request.
const COMPRESSIBLE = new Set(['.js', '.css', '.svg', '.json', '.txt', '.map', '.wasm']);
const MIN_BYTES = 1024;
const distDir = path.resolve(__dirname, '../dist');

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

let compressed = 0;
for (const file of walk(distDir)) {
  if (!COMPRESSIBLE.has(path.extname(file))) continue;
  if (statSync(file).size < MIN_BYTES) continue;
  const contents = readFileSync(file);
  writeFileSync(`${file}.gz`, gzipSync(contents, { level: 9 }));
  writeFileSync(
    `${file}.br`,
    brotliCompressSync(contents, {
      params: {
        [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
        [zlibConstants.BROTLI_PARAM_SIZE_HINT]: contents.length,
      },
    })
  );
  compressed++;
}
console.log(`Precompressed ${compressed} static assets (.gz + .br siblings).`);
