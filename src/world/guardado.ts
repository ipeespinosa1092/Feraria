import { emptyProfile, upgrade, type Profile } from './partida';
import { readCopy, writeCopy, type Backup } from './copia';

// La partida normal y las pruebas con salto de zona nunca comparten recompensas.
const key = 'feraria.mapa1.v1' + (new URLSearchParams(location.search).get('dev')==='1' ? '.dev' : '');
const demo = new URLSearchParams(location.search).get('combate') ?? '';
export const rehearsal = import.meta.env.DEV && ['experiencia','evolucion','rangos','relevo','paseo','tienda'].includes(demo);
let memory: Profile | undefined = rehearsal ? emptyProfile() : undefined;
let failed = false;
function warn() {
  if(failed) return;
  failed=true;
  const note=document.createElement('div');
  note.textContent='Sin guardado local. La partida dura hasta que cierres esta página.';
  note.style.cssText='position:fixed;bottom:0;background:#fff2c9;color:#341f13;font:13px sans-serif;z-index:9';
  document.body.append(note);
}
export function profile():Profile {
  if(memory) return memory;
  try {
    const raw=localStorage.getItem(key);
    if(raw) memory=upgrade(JSON.parse(raw));
  } catch { warn(); }
  return memory??=emptyProfile();
}
export function save() {
  if(rehearsal || !memory || failed) return;
  try { localStorage.setItem(key,JSON.stringify(memory)); }
  catch { warn(); }
}

// Al cargar una copia, la partida que había se aparta aquí para poder deshacerlo.
const previousKey = key + '.anterior';
let memoryPrevious: string | null = null;

export function previousCopy(): Backup | undefined {
  try {
    const raw = rehearsal ? memoryPrevious : localStorage.getItem(previousKey);
    const copy = raw ? readCopy(raw) : undefined;
    return typeof copy === 'object' ? copy : undefined;
  } catch { return undefined; }
}

/** Sustituye la partida entera. Si algo no se puede guardar, todo queda como estaba. */
export function loadCopy(next: Profile): boolean {
  const current = profile();
  const old = current.starter ? writeCopy(current) : null;
  if (rehearsal) {
    if (old) memoryPrevious = old;
    memory = next;
    return true;
  }
  let before: string | null = null;
  try {
    before = localStorage.getItem(previousKey);
    if (old) localStorage.setItem(previousKey, old);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    try {
      if (before === null) localStorage.removeItem(previousKey);
      else localStorage.setItem(previousKey, before);
    } catch { /* sin almacenamiento no hay nada que devolver */ }
    return false;
  }
  failed = false;
  memory = next;
  return true;
}

// Descartar solo la aventura actual, nunca otras claves del navegador.
export function resetAdventure() {
  const clean=emptyProfile();
  if (rehearsal) { memory=clean; return true; }
  try {
    localStorage.setItem(key,JSON.stringify(clean));
    failed=false;
  } catch {
    warn();
    return false;
  }
  memory=clean;
  return true;
}
