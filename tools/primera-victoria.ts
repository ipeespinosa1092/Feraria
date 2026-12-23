// node tools/run-sim.mjs primera-victoria
// Cuántos intentos hacen falta para liberar a Creddie empezando de cero y conservando
// entre intentos solo las cartas aseguradas en las hogueras. Después, cinco revanchas.
// Variables: TRIALS (partidas por ruta y estilo), RUTA, ESTILO, SEMILLA y AJUSTE (JSON con números de prueba).
import '../src/data/edits';
import { starters, settings, bossBoost, leader, squadLimit } from '../src/data/trigales';
import { emptyProfile, excess, sell, startRun, type Profile } from '../src/world/partida';
import { playRun, routes, zones, type Style } from './jugador';

type Tuning = { salvajes?: number; jefe?: Partial<typeof bossBoost>; lider?: Partial<typeof leader.boost>; niveles?: Record<string, string> };
const tuning: Tuning = JSON.parse(process.env.AJUSTE ?? '{}');
if (tuning.salvajes) settings.inkHp = tuning.salvajes;
Object.assign(bossBoost, tuning.jefe);
Object.assign(leader.boost, tuning.lider);
for (const [key, levels] of Object.entries(tuning.niveles ?? {})) {
  const found = zones.get(key.split('/')[0])?.find((o) => o.key === key);
  if (!found) throw Error('No existe ' + key);
  found.p.niveles = levels;
}

let seed = Number(process.env.SEMILLA ?? 8971);
const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const n = Number(process.env.TRIALS ?? 1200);
const cap = 40;
const pct = (a: number, b: number) => (100 * a / Math.max(1, b)).toFixed(0).padStart(3) + '%';

function begin(p: Profile, starter: string) {
  while (excess(p)) sell(p, excess(p)![0].id, excess(p)!.length - 1);
  const extras = Object.keys(p.album.copies).filter((id) => id !== starter).map((id) => p.album.copies[id][0]);
  startRun(p, starter, extras.slice(0, squadLimit - 1), rng);
  return p.run!.team.length;
}

// «prudente» ensaya cada cambio y tarda unas 50 veces más: usar pocas partidas y una ruta por proceso.
for (const style of [process.env.ESTILO ?? 'directo'] as Style[]) {
  for (const name of Object.keys(routes)) {
    if (process.env.RUTA && process.env.RUTA !== name) continue;
    const attempts: number[] = [];
    const falls: Record<string, number> = {};
    const first: Record<string, number> = {};
    const tries: Record<string, number[]> = {};
    let rematches = 0;
    let rewins = 0;
    let size = 0;
    for (let i = 0; i < n; i++) {
      const starter = starters[i % starters.length];
      const p = emptyProfile();
      let used = 0;
      while (!p.wins && used < cap) {
        used++;
        begin(p, starter);
        const fell = playRun(p, name, rng, style);
        if (used === 1 && fell) falls[fell] = (falls[fell] ?? 0) + 1;
      }
      attempts.push(p.wins ? used : Infinity);
      (tries[starter] ??= []).push(p.wins ? used : Infinity);
      if (used === 1) first[starter] = (first[starter] ?? 0) + 1;
      for (let k = 0; p.wins && k < 5; k++) {
        size += begin(p, starter);
        rematches++;
        if (!playRun(p, name, rng, style)) rewins++;
      }
    }
    const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    const by = (k: number) => pct(attempts.filter((a) => a <= k).length, n);
    console.log(`${style} · ${name} · intento 1:${by(1)} · 2:${by(2)} · 3:${by(3)} · 5:${by(5)} · mediana ${median(attempts)} · revanchas${pct(rewins, rematches)} con ${(size / rematches).toFixed(1)}`);
    console.log('   primer intento / mediana:', starters.map((s) => `${s}${pct(first[s] ?? 0, n / starters.length)}/${median(tries[s])}`).join(' '));
    console.log('   caídas en el primer intento:', Object.entries(falls).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + pct(v, n)).join(' '));
  }
}
