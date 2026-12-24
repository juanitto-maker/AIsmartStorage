// Small test runner for the pure logic (run with "npm test").
// It loads every src/**/*.test.ts through Vite, which is already a dev
// dependency, so no test framework has to be added. The tests use node:test,
// which prints the report and makes the process exit non-zero on a failure.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const tests = readdirSync(join(root, 'src'), { recursive: true })
  .map((name) => String(name).replace(/\\/g, '/'))
  .filter((name) => name.endsWith('.test.ts'))
  .sort();

if (tests.length === 0) {
  console.error('No test files found under src/.');
  process.exit(1);
}

const server = await createServer({
  root,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});

try {
  for (const name of tests) {
    await server.ssrLoadModule(`/src/${name}`);
  }
} finally {
  await server.close();
}
