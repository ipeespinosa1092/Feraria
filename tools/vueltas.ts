import { simulateTurn as finishTurn } from './simular-turno';
// node tools/run-sim.mjs vueltas
import { readFileSync } from 'node:fs';
import '../src/data/edits';
import { starters, settings, encounters, alphaMoves, leader } from '../src/data/trigales';
import { tiledProps, doorsOf, type ZoneMapData } from '../src/world/zoneMap';
import { emptyProfile, startRun, camp, chooseCard, beginFight,  openPack, battleFor,
  useItem, restAtAlpha, type Profile, type Run, type Props } from '../src/world/partida';
import { calcDamage, usesLeft } from '../src/battle/Battle';
import { isDamaging } from '../src/data/moves';
import { pool, type Copy } from '../src/data/sobres';

const early=!!process.env.EARLY;
settings.inkHp=Number(process.env.INK??settings.inkHp);
let seed=8971;
const rng=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const read=(file:string)=>JSON.parse(readFileSync('public/assets/mapa1/'+file,'utf8'));
const map:ZoneMapData=read('mapa1.json');
const zones=new Map<string,{key:string;p:Props}[]>();
for(const z of map.zonas) {
  const objs=read(z.archivo).layers.find(l=>l.name==='objetos').objects;
  zones.set(z.id,objs.map(o=>({key:z.id+'/'+o.name,p:tiledProps(o)})));
}
const routes={
  minima:'Z1 Z2 Z3 Z4 Z4b Z4 Z5 Z5e Z5f Z6b Z6 Z6b Z6 Z7',
  casi:'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5f Z6b Z6 Z6b Z6 Z7',
  completa:'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5 Z5b Z5 Z5e Z5f Z6b Z6 Z6b Z6 Z7',
};
function attack(r:Run) {
  const b=battleFor(r,rng);
  const scores=b.player.moves.map(m=>{
    if(!usesLeft(b.player,m)) return -1;
    if(m.heal && b.player.hp<b.player.maxHp*.36) return b.player.maxHp*.35;
    if(!isDamaging(m)) return 0;
    const damage=calcDamage(b.player,b.enemy,m,()=>.5).amount;
    return damage*m.accuracy/100*(m.hits?(m.hits[0]+m.hits[1])/2:1)*(m.priority?1.06:1);
  });
  const i=scores.indexOf(Math.max(...scores));
  return {b,events:b.playTurn(i)};
}

function support(r:Run) {
  for(const [i,m] of r.team.entries()) {
    if(!m.fighter.hp) useItem(r,'revivir',i);
    else if(m.fighter.hp<=m.fighter.maxHp/2) useItem(r,'pocion',i);
  }
  const first=r.team.findIndex(m=>m.fighter.hp>0);
  if(first>=0) r.active=first;
}

if(process.env.ALPHA) encounters['Z5b/alfa']=[process.env.ALPHA];
if(process.env.MOVES) alphaMoves.splice(0,alphaMoves.length,...process.env.MOVES.split(','));
if(process.env.BOOST) [leader.boost.hp,leader.boost.stats]=process.env.BOOST.split(',').map(Number);
const n=Number(process.env.TRIALS??6000);
for(const [name,path] of Object.entries(routes)) {
  if(process.env.ROUTE && name!==process.env.ROUTE) continue;
  const route=path.split(' ');
  for(const [i,z] of route.entries()) if(i && !doorsOf(map,route[i-1]).some(d=>d.to===z)) throw Error('Puerta inexistente');
  seed=8971;
  for(const veteran of [false,true]) {
    if(veteran && (process.env.FIRST||process.env.SQUAD)) continue;
    const report:Record<string,{enter:number;wins:number;levels:number;high:number;at14:number}>={};
    const fallen:Record<string,number>={};
    const byStarter=starters.map(()=>0);
    for(let i=0;i<n;i++) {
      const count=Number(process.env.SQUAD);
      if(count) seed=8971+i*113;
      const p=emptyProfile();
      if(process.env.LIDER) p.wins=1; // Creddie ya libre: el final es el entrenador
      const extras:Copy[]=[];
      const starter=starters[i%starters.length];
      startRun(p,starter,[],rng);
      if(count) {
        const eligible=pool.filter(c=>c.rarity!=='mitica');
        while(eligible.length){
          const c=eligible.splice(Math.floor(rng()*eligible.length),1)[0];
          extras.push({...p.starter!,id:c.id});
        }
        p.run=undefined;
        startRun(p,starter,extras.slice(0,count-1),rng);
        if(p.run!.team.length!==count) throw Error('Tamaño inicial incorrecto');
      } else if(veteran) {
        openPack(p,'prev1',1,rng);
        chooseCard(p.run!,0);
        openPack(p,'prev2',2,rng);
        chooseCard(p.run!,p.run!.pack!.offers[0].id===p.run!.pending[0].id?1:0);
        extras.push(...p.run!.pending);
        camp(p,'prev');
        p.run=undefined;
        startRun(p,starter,extras,rng);
      }
      const r=p.run!;
      for(const [step,z] of route.entries()) {
        if(route.indexOf(z)!==step) {
          if(!early && z==='Z6b') camp(p,'Z6b/hoguera');
          continue;
        }
        r.zone=z;
        restAtAlpha(r);
        const row=report[z]??={enter:0,wins:0,levels:0,high:0,at14:0};
        row.enter++;
        row.levels+=r.team.reduce((s,m)=>s+m.fighter.level,0)/r.team.length;
        const top=Math.max(...r.team.map(m=>m.fighter.level));
        row.high+=top;
        if(top>=14) row.at14++;
        for(const {key,p:props} of zones.get(z)!) {
          if(props.tipo==='sobre') {
            openPack(p,key,props.opciones?2:1,rng);
            const fresh=r.pack!.offers.findIndex(c=>!r.team.some(m=>m.copy.id===c.id));
            chooseCard(r,Math.max(0,fresh));
            if(count && r.team.length>count) r.team.pop(); // Comparar también el límite anterior.
          }
          if(props.tipo==='cofre') r.items[String(props.recompensa)]++;
          if(props.tipo==='hoguera' && (z!=='Z6b' || early)) camp(p,key);
          if(!props.nivel && !props.niveles) continue;
          if(name==='minima' && !props.obligatorio) continue;
          if(z==='Z5' && name!=='completa') continue;
          support(r);
          beginFight(p,key,props,rng);
          let turns=0;
          while(p.run && r.fight){
            if(++turns>250) throw Error('Combate atascado '+key);
            const {b,events}=attack(r);
            finishTurn(p,b,events);
          }
          if(!p.run){if(starter==='cuprynx' && p.ending!=='win') fallen[key]=(fallen[key]??0)+1; break;}
        }
        if(p.ending==='loss') break;
        row.wins++;

      }
      if(p.ending==='win' && !p.album.copies[starter].some(c=>c.level===15)) throw Error('Nivel final incorrecto');
      if(p.ending==='win' && (p.run || !process.env.LIDER && p.album.copies.creddie)) throw Error('Final incompleto');
      if(p.ending==='win') byStarter[i%starters.length]++;
    }
    if(process.env.DETAIL) console.log(fallen);
    console.log(name,process.env.SQUAD??(veteran?'con dos cartas':'solo inicial'),n,byStarter);
    for(const [z,d] of Object.entries(report)) console.log(z,d.wins+'/'+d.enter, (100*d.wins/d.enter).toFixed(1)+'%',(d.levels/d.enter).toFixed(1),(d.high/d.enter).toFixed(1),d.at14);
  }
}
