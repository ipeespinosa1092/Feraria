import { emptyProfile, type Profile } from './partida';

// La partida normal y las pruebas con salto de zona nunca comparten recompensas.
const key = 'feraria.mapa1.v1' + (new URLSearchParams(location.search).get('dev')==='1' ? '.dev' : '');
const demo = new URLSearchParams(location.search).get('combate') ?? '';
export const rehearsal = import.meta.env.DEV && ['experiencia','relevo','paseo'].includes(demo);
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
    if(raw) memory=JSON.parse(raw);
  } catch { warn(); }
  return memory??=emptyProfile();
}
export function save() {
  if(rehearsal || !memory || failed) return;
  try { localStorage.setItem(key,JSON.stringify(memory)); }
  catch { warn(); }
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
