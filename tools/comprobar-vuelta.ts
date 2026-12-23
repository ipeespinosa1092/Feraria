import { simulateTurn as finishTurn } from './simular-turno';
// node tools/run-sim.mjs comprobar-vuelta
import assert from 'node:assert/strict';
import '../src/data/edits';
import { starters, levelAt } from '../src/data/trigales';
import { pool, drawPack, freed } from '../src/data/sobres';
import { readCopy, writeCopy } from '../src/world/copia';
import { isDamaging } from '../src/data/moves';
import { createFighter } from "../src/battle/Battle";
import { wildAt, growth, finishTurn as settle, teach, teachable, swapPlaces, readyToEvolve, evolutionMoves, evolveCard, secure, reward, upgrade, abandonRun, emptyProfile, startRun, recruit, species, camp, chooseCard, beginFight,
   openPack, battleFor, switchTo, useItem, restAtAlpha, reserveSale, excess } from '../src/world/partida';

const rng=()=>.42;
const reload=<T>(p:T):T=>JSON.parse(JSON.stringify(p));
let p=emptyProfile();
startRun(p,'pyrewt',[],rng);
for(const id of [...starters,...pool.map(c=>c.id),'creddie']) {
  assert(recruit({...p.starter!,id}).fighter.moves.some(isDamaging),id);
}
openPack(p,'era',1,rng);
const first=p.run!.pack!.offers[0];
p=reload(p);
openPack(p,'era',1,()=>.93);
assert.deepEqual(p.run!.pack!.offers[0],first);
chooseCard(p.run!,0);
camp(p,'granero');
const ally=p.run!.team[1].fighter;
ally.hp=0;
camp(p,'granero');
assert.equal(ally.hp,0);
p.run!.items.revivir=1;
assert(useItem(p.run!,'revivir',1));
assert.equal(ally.hp,Math.ceil(ally.maxHp/2));
p.run!.items.pocion=1;
assert(useItem(p.run!,'pocion',1));
assert.equal(ally.hp,ally.maxHp);
openPack(p,'charca',1,rng);
chooseCard(p.run!,0);
assert.equal(p.run!.team.length,2); // La copia repetida va al álbum.
p.run!.zone='Z5b';
ally.hp=0;
assert(restAtAlpha(p.run!));
assert.equal(ally.hp,ally.maxHp);
ally.hp=1;
assert(!restAtAlpha(p.run!));
assert.equal(ally.hp,1);
beginFight(p,'Z5b/alfa',{tipo:'alfa',nivel:14},rng);
p=reload(p);
assert(switchTo(p.run!,1));
for(const m of p.run!.team) m.fighter.hp=1;
let battle=battleFor(p.run!,rng);
const events=battle.afterSwitch();
assert(events.some(e=>e.kind==='use'&&e.side==='enemy'));
assert(!events.some(e=>e.kind==='use'&&e.side==='player'));
finishTurn(p,battle,events);
for(let n=0;p.run && n<10;n++){
  battle=battleFor(p.run,rng);
  finishTurn(p,battle,battle.playTurn(0,0));
}
assert.equal(p.ending,'loss');
assert.equal(p.run,undefined);
assert.equal(p.lost,1);
assert.deepEqual(p.album.copies[first.id],[first]);
startRun(p,'pyrewt',[first],rng);
assert.equal(p.run!.zone,'Z1');
assert(p.run!.team.every(m=>m.fighter.level===5));
assert.deepEqual(p.run!.done,[]);
openPack(p,'alfa',2,rng);
const offered=reload(p.run!.pack!.offers);
assert.notEqual(offered[0].id,offered[1].id);
chooseCard(p.run!,1);
assert.deepEqual(p.run!.pending,[offered[1]]);
abandonRun(p);
assert.equal(p.run,undefined);
assert.equal(p.album.copies[first.id].length,1);
p.album.copies[first.id]=Array(6).fill(first);
assert(excess(p));
reserveSale(p,3);
assert.equal(p.sales.length,1);
assert(!excess(p));
console.log('OK · Iniciales, sobres, guardado, hoguera, objetos, relevos, derrota ante el Alfa, reinicio y copias.');

const trial=emptyProfile();
startRun(trial,'pyrewt',['falkryo','axozap'].map(id=>({...first,id})),rng);
const run=trial.run!;
beginFight(trial,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
const duel=battleFor(run,rng);
duel.player.hp=0;
duel.enemy.hp-=4;
assert.equal(settle(trial,duel,[],{replacement:2}),'relay');
assert.equal(run.active,2);
assert.equal(battleFor(run,rng).enemy.hp,duel.enemy.hp);
for (const accept of [true,false]) {
  const test=emptyProfile();
  startRun(test,'pyrewt',[first],rng);
  beginFight(test,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  const team=test.run!.team;
  const lead=team[0];
  lead.fighter=createFighter(lead.fighter.data,11,lead.copy.iv);
  lead.xp=2700;
  const battle=battleFor(test.run!,rng);
  battle.enemy.hp=0;
  const won=reward(battle.enemy,'rival');
  const gains=growth(team,0,won);
  assert.equal(gains[0].learned[0].name,'Rueda de fuego');
  if (accept) gains[0].moves[2]=gains[0].learned[0];
  assert.equal(settle(test,battle,[],{gains}),'relay');
  const saved=reload(team);
  assert.equal(saved[0].fighter.level,12);
  assert.equal(saved[0].xp,2700+won);
  assert.equal(saved[1].xp,won/2);
  assert.equal(saved[0].fighter.moves.some(m=>m.name==='Rueda de fuego'),accept);
  assert.deepEqual(growth(saved,0,won)[0].learned,[]);
}
// Enseñar ataques: entre los aprendidos hasta su nivel, hasta cuatro y con uno que haga daño.
{
  const p=emptyProfile();
  startRun(p,'pyrewt',[],rng);
  const r=p.run!;
  const f=r.team[0].fighter;
  assert.deepEqual(f.moves.map(m=>m.id),['empujon','brasa']);
  assert(!teach(r,0,['rueda-fuego']));
  f.level=12;
  const all=teachable(f).map(m=>m.id);
  assert(all.includes('rueda-fuego') && all.length>4);
  assert(!teach(r,0,[]));
  assert(!teach(r,0,all.slice(0,5)));
  assert(!teach(r,0,['brasa','brasa']));
  assert(teach(r,0,['rueda-fuego','brasa']));
  assert.deepEqual(f.moves.map(m=>m.id),['rueda-fuego','brasa']);
  // Los usos bajan, siguen entre rivales y vuelven en el siguiente combate.
  beginFight(p,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  assert(!teach(r,0,['brasa']));
  const b=battleFor(r,()=>.5);
  b.enemy.hp=1;
  const events=b.playTurn(1,0);
  assert.equal(b.player.used!.brasa,1);
  if(b.isOver) settle(p,b,events,{gains:growth(r.team,0,100)});
  assert.equal(battleFor(r,rng).player.used!.brasa,1);
  b.player.used={brasa:20,'rueda-fuego':15};
  b.player.hp=b.player.maxHp;
  b.enemy.hp=b.enemy.maxHp=999;
  const last=b.playTurn(0,0).find(e=>e.kind==='use' && e.side==='player');
  assert.equal(last?.kind==='use' && last.move.id,'golpe-emergencia');
  r.fight=undefined;
  r.done=[];
  beginFight(p,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  assert.equal(r.team[0].fighter.used,undefined);
}
// Mover: intercambia sitios, la primera es la líder y nunca queda delante una sin vida.
{
  const p=emptyProfile();
  startRun(p,'pyrewt',[first,{...first,id:'falkryo'}],rng);
  const r=p.run!;
  const names=()=>r.team.map(m=>m.fighter.data.id);
  const [a,b,c]=names();
  switchTo(r,1);
  assert(swapPlaces(r,1,2));
  assert.deepEqual(names(),[c,a,b]);
  assert.equal(r.active,0);
  r.team[2].fighter.hp=0;
  assert(!swapPlaces(r,0,2));
  assert(!swapPlaces(r,2,0));
  assert(swapPlaces(r,1,2));
  assert.deepEqual(names(),[c,b,a]);
}
console.log('OK · Enseñar ataques, usos por combate y golpe de emergencia.');
// Experiencia según el rival, y vueltas empezadas con la escala antigua.
const foe=(id:string,level:number)=>createFighter(species(id),level);
assert.equal(reward(foe('sheafy',5),'borron'),200);
assert.equal(reward(foe('hopkit',14),'alfa'),840);
{
  const old=[1,2,3,3.5,4,5,9,12,14,16];
  const before=(xp:number)=>5+old.filter(n=>n<=xp).length;
  for(let xp=0;xp<=30;xp+=.5) {
    const p=emptyProfile();
    startRun(p,'pyrewt',[],rng);
    delete p.run!.xpScale;
    p.run!.team[0].xp=xp;
    upgrade(p);
    const now=p.run!.team[0].xp;
    assert.equal(levelAt(now),before(xp),'xp '+xp);
    assert.equal(upgrade(p).run!.team[0].xp,now);
  }
}
console.log('OK · Experiencia por rival y conversión de vueltas anteriores.');
// Evolución: en combate, al completar el mapa, una sola carta por copia y sin perder a la original.
{
  const hopkit={...first,id:'hopkit'};
  const p=emptyProfile();
  startRun(p,'pyrewt',[],rng);
  p.run=undefined;
  p.album.copies.hopkit=[reload(hopkit)];
  const begin=()=>{
    startRun(p,'pyrewt',[reload(p.album.copies.hopkit[0])],rng);
    const m=p.run!.team[1];
    m.fighter=createFighter(m.fighter.data,13,m.copy.iv);
    m.xp=5000;
    m.fighter.hp=Math.round(m.fighter.maxHp/2);
    return m;
  };
  const winOne=(answer:'evolve'|'later')=>{
    const b=battleFor(p.run!,rng);
    b.enemy.hp=0;
    const gains=growth(p.run!.team,p.run!.active,reward(b.enemy,p.run!.fight!.kind));
    const ready=readyToEvolve(p.run!,gains);
    const kind=settle(p,b,[],{gains,[answer]:ready});
    return {ready,kind};
  };
  // El suplente evoluciona con un rival todavía en pie.
  let m=begin();
  const moves=m.fighter.moves.map(x=>x.id);
  beginFight(p,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  assert.deepEqual(winOne('evolve'),{ready:[1],kind:'relay'});
  assert.equal(m.fighter.data.id,'harrowhare');
  assert.equal(m.fighter.level,14);
  assert.deepEqual(m.fighter.moves.map(x=>x.id),moves);
  assert(Math.abs(m.fighter.hp/m.fighter.maxHp-.5)<.05);
  assert.deepEqual(evolutionMoves('hopkit',14).map(x=>x.name),['Rodillazo']);
  assert.deepEqual(p.run!.pending.map(c=>[c.id,c.level]),[['harrowhare',14]]);
  assert.deepEqual(p.run!.pending[0].iv,hopkit.iv);
  assert.deepEqual(winOne('evolve'),{ready:[],kind:'map'});
  const copy=readCopy(writeCopy(p));
  assert(typeof copy==='object','copia: '+copy);
  // Si se pierde sin asegurar, queda Hopkit y se puede repetir.
  abandonRun(p);
  assert.equal(p.album.copies.harrowhare,undefined);
  assert(!p.album.copies.hopkit[0].evolved);
  m=begin();
  beginFight(p,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  winOne('evolve');
  secure(p);
  assert.equal(p.album.copies.harrowhare.length,1);
  assert.equal(p.album.copies.hopkit.length,1);
  assert(p.album.copies.hopkit[0].evolved);
  abandonRun(p);
  // Otra vuelta: vuelve a evolucionar, sin segunda carta. Harrowhare no puede salir de inicio.
  startRun(p,'pyrewt',[p.album.copies.harrowhare[0]],rng);
  assert.equal(p.run!.team.length,1);
  p.run=undefined;
  m=begin();
  beginFight(p,'Z4/rival',{tipo:'rival',niveles:'8,9'},rng);
  assert.deepEqual(winOne('evolve').ready,[1]);
  assert.equal(p.run!.pending.length,0);
  abandonRun(p);
  // «Ahora no»: no insiste en la vuelta y se ofrece al completar el mapa.
  const q=emptyProfile();
  startRun(q,'pyrewt',[hopkit],rng);
  q.album.copies.hopkit=[reload(hopkit)];
  q.run!.team[1].later=true;
  beginFight(q,'Z7/creddie',{tipo:'jefe',nivel:14},rng);
  const last=battleFor(q.run!,rng);
  last.enemy.hp=0;
  const gains=growth(q.run!.team,0,9999);
  assert.deepEqual(readyToEvolve(q.run!,gains),[]);
  assert.equal(settle(q,last,[],{gains}),'win');
  assert.equal(q.evolving?.length,1);
  assert(typeof readCopy(writeCopy(q))==='object');
  const no=reload(q);
  evolveCard(no,false);
  assert.equal(no.album.copies.harrowhare,undefined);
  assert.equal(no.evolving,undefined);
  evolveCard(q,true);
  assert.equal(q.album.copies.harrowhare[0].level,15);
  assert.equal(q.album.copies.hopkit[0].level,15);
  assert(q.album.copies.hopkit[0].evolved);
  // Ya dio su carta: al volver a completar el mapa no se repite.
  startRun(q,'pyrewt',[reload(q.album.copies.hopkit[0])],rng);
  beginFight(q,'Z7/creddie',{tipo:'jefe',nivel:14},rng);
  while(q.run) {
    const b=battleFor(q.run,rng);
    b.enemy.hp=0;
    settle(q,b,[],{gains:growth(q.run.team,0,10)});
  }
  assert.equal(q.evolving,undefined);
}
console.log('OK · Evolución en combate y al completar el mapa, una carta por copia.');
console.log('OK · Relevo manual, experiencia compartida, aprender y rechazar ataques.');

// Liberar a Creddie: sin carta de regalo, carta en los sobres y entrenador en las vueltas siguientes.
const story=emptyProfile();
const boss={tipo:'jefe',nivel:14};
function beatFinal() {
  beginFight(story,'Z7/creddie',boss,rng);
  const kind=story.run!.fight!.kind;
  const names=story.run!.fight!.foes.map(f=>f.data.id+' '+f.level);
  while(story.run) {
    const b=battleFor(story.run,rng);
    b.enemy.hp=0;
    finishTurn(story,b,[]);
  }
  assert.equal(story.ending,'win');
  return {kind,names};
}
startRun(story,'pyrewt',[],rng);
openPack(story,'antes',1,()=>.01);
assert.notEqual(story.run!.pack!.offers[0].id,'creddie');
chooseCard(story.run!,0);
assert.deepEqual(beatFinal(),{kind:'jefe',names:['creddie 14']});
assert.equal(story.album.copies.creddie,undefined);
startRun(story,'pyrewt',[],rng);
openPack(story,'despues',1,()=>.01);
assert.equal(story.run!.pack!.offers[0].id,'creddie');
chooseCard(story.run!,0);
assert.deepEqual(beatFinal(),{kind:'lider',names:['chickling 13','rakkit 13','hopkit 14']});
assert.equal(story.album.copies.creddie.length,1);
assert.equal(story.wins,2);
for(const size of [1,2] as const) {
  let hits=0;
  const total=100000;
  for(let i=0;i<total;i++) {
    const pack=drawPack(size,Math.random,true);
    assert.equal(new Set(pack.map(c=>c.id)).size,size);
    if(pack.some(c=>c.id===freed.id)) hits++;
    assert(size===2 || i>2000 || !drawPack(1).some(c=>c.id===freed.id));
  }
  assert(Math.abs(hits/total-freed.chance)<.003,'Frecuencia '+hits/total);
}
console.log('OK · Creddie liberado sin carta, su carta en los sobres y entrenador de Fera.');

const drawn=new Set<string>();
for(let i=0;i<1000;i++){
  const p=emptyProfile();
  startRun(p,'pyrewt',[],()=>i/1000);
  const key='Z2/borron_1';
  const id=wildAt(p.run!,key);
  drawn.add(id);
  const saved=reload(p);
  beginFight(saved,key,{tipo:'borron',nivel:5},rng);
  assert.equal(saved.run!.fight!.foes[0].data.id,id);
}
assert.deepEqual(drawn,new Set(pool.map(c=>c.id)));
console.log('OK · Las ocho especies aparecen y coinciden al cargar y combatir.');

const six=emptyProfile();
startRun(six,'pyrewt',pool.slice(0,5).map(c=>({...first,id:c.id})),rng);
assert.equal(six.run!.team.length,6);
assert(switchTo(six.run!,5));
six.run!.pack={key:'full',size:1,offers:[{...first,id:pool[5].id}]};
chooseCard(six.run!,0);
assert.equal(six.run!.team.length,6);
assert.equal(six.run!.pending[0].id,pool[5].id);
assert.equal(reload(six).run!.active,5);
console.log('OK · Sexto integrante, cambio de líder y carta sobrante.');
