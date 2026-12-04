// Ejecuta un script de tools/ usando Vite (sin instalar nada extra).
// Uso: node tools/run-sim.mjs            -> tools/simulate.ts
import { createServer } from 'vite';
const name = process.argv[2] ?? 'simulate';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try { await server.ssrLoadModule(`/tools/${name}.ts`); } finally { await server.close(); }
