// Native Node ESM smoke test: transpile without bundling, matching serverless
// entrypoint module boundaries. A missing extension or dependency fails CI.
import { build } from 'esbuild';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root = process.cwd();
const temp = await mkdtemp(join(root, '.api-esm-test-'));
async function listTs(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await listTs(path));
    else if (entry.name.endsWith('.ts')) result.push(relative(root, path));
  }
  return result;
}
try {
  const apiEntries = await listTs(join(root, 'api'));
  const dependencies = [
    'src/server/sharedHandlers.ts', 'src/server/providerInterfaces.ts',
    'src/server/supabaseServer.ts',
    'src/data/v6EcosystemData.ts', 'src/utils/naturalSearchParser.ts',
    'src/utils/catalogCounting.ts', 'src/utils/partnerPlans.ts',
  ];
  await build({ entryPoints: [...apiEntries, ...dependencies], outbase: root,
    outdir: temp, platform: 'node', target: 'node22', format: 'esm',
    bundle: false, logLevel: 'silent' });
  for (const entry of apiEntries) {
    const module = await import(pathToFileURL(join(temp, entry.replace(/\.ts$/, '.js'))).href);
    assert.equal(typeof module.default, 'function', entry);
  }
  const { default: health } = await import(pathToFileURL(join(temp, 'api/health.js')).href);
  let status = 200, body;
  const response = { setHeader() {}, status(code) { status = code; return this; },
    json(value) { body = value; return this; }, end() { return this; } };
  await health({ method: 'GET', headers: {} }, response);
  assert.equal(status, 200);
  assert.equal(body.version, 'v17.0.0-rc2');
  assert.equal(body.livePaymentsEnabled, false);
  console.log(`Native Node ESM: ${apiEntries.length} Vercel entrypoints loaded; health returned 200 (${body.version})`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
