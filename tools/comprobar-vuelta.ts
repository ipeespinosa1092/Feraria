// node tools/run-sim.mjs comprobar-vuelta
import assert from 'node:assert/strict';
import '../src/data/edits';
import { starters } from '../src/data/trigales';
import { pool } from '../src/data/sobres';
import { isDamaging } from '../src/data/moves';
import { abandonRun, emptyProfile, startRun, recruit, camp, chooseCard, beginFight,
  finishTurn, openPack, battleFor, switchTo, useItem, restAtAlpha, reserveSale, excess } from '../src/world/partida';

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
