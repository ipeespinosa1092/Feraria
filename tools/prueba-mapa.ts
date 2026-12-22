import { squadLimit } from '../src/data/trigales';
// node tools/run-sim.mjs prueba-mapa
import { readFileSync } from 'node:fs';
import { doorsOf, doorCells, tiledProps, type ZoneMapData } from '../src/world/zoneMap';
import { drawPack, keep, reveal, pool, type Collection } from '../src/data/sobres';
import '../src/data/edits';
import { Battle, createFighter } from '../src/battle/Battle';
import { CREATURES, getCreature } from '../src/data/creatures';
import { rollIVs } from '../src/data/individuals';

let seed = 93741;
const rng = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
const read = (file:string) => JSON.parse(readFileSync('public/assets/mapa1/' + file,'utf8'));
const map: ZoneMapData = read('mapa1.json');
const levels: Record<string,number[]> = {};
const near = (x:number,y:number) => [[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
let entrances = 0, checks = 0;
for (const zone of map.zonas) {
  const z = read(zone.archivo);
  const t = z.tilewidth;
  const walls = new Set<number>();
  const goals: {name:string; cells:number[][]}[] = [];
  const key = (x:number,y:number) => y*z.width+x;
  const valid = (x:number,y:number) => x>=0 && y>=0 && x<z.width && y<z.height;
  z.layers.find(l=>l.name==='colisiones').data.forEach((v,i)=>{ if(v) walls.add(i); });
  const doors = doorsOf(map,zone.id).flatMap(d=>doorCells(d.side,z.width,z.height));
  const starts = [...doors];
  const fights = levels[zone.id] = [] as number[];
  for (const o of z.layers.find(l=>l.name==='objetos').objects) {
    const p = tiledProps(o);
    if (p.tipo === 'puerta') continue;
    if (o.name==='inicio') { starts.push({x:Math.floor(o.x/t),y:Math.floor(o.y/t)}); continue; }
    const cells = [];
    if(o.gid) {
      const x=Math.floor((o.x+o.width/2)/t), y=Math.floor((o.y-1)/t);
      walls.add(key(x,y));
      cells.push([x,y]);
    } else {
      for(let dx=0;dx<Math.max(1,Math.round(o.width/t));dx++)
        for(let dy=0;dy<Math.max(1,Math.round(o.height/t));dy++)
          cells.push([Math.floor(o.x/t)+dx, Math.floor(o.y/t)+dy]);
    }
    goals.push({name:o.name,cells});
    if (p.niveles) fights.push(...String(p.niveles).split(',').map(Number));
    else if (p.nivel) fights.push(...Array(Number(p.criaturas||1)).fill(Number(p.nivel)));
  }
  for(const d of doors) walls.delete(key(d.x,d.y));
  for (const start of starts) {
    entrances++;
    const queue = [start];
    const seen = new Set([key(start.x,start.y)]);
    const reached = ([x,y]:number[]) => valid(x,y) && seen.has(key(x,y));
    for (const pos of queue) for(const [x,y] of near(pos.x,pos.y)) {
      if(valid(x,y) && !walls.has(key(x,y)) && !reached([x,y])) {
        seen.add(key(x,y));
        queue.push({x,y});
      }
    }
    for (const goal of goals) {
      checks++;
      if(!goal.cells.some(([x,y])=>near(x,y).some(reached))) throw Error(zone.id+' inaccesible: '+goal.name);
    }
    if(!doors.every(d=>reached([d.x,d.y]))) throw Error(zone.id+' puerta aislada');
  }
}
console.log(map.zonas.length,'zonas,',entrances,'entradas,',checks,'accesos a objetos verificados');
for(const lock of ['Z2','Z3','Z4','Z6']) {
  const visited = new Set([map.inicial]);
  for (const id of visited) for (const d of doorsOf(map,id)) if(id!==lock || !d.locked) visited.add(d.to);
  if(visited.has('Z7')) throw Error('Se puede saltar '+lock);
}

for(const size of [1,2] as const) {
  const freq = Object.fromEntries(pool.map(c=>[c.id,0]));
  for(let n=0;n<100000;n++) {
    const pack = drawPack(size,rng);
    if(new Set(pack.map(c=>c.id)).size!==size) throw Error('Duplicado');
    for(const c of pack) freq[c.id]++;
  }
  console.log('Sobre',size,freq);
}
const album:Collection={offer:[],copies:{},seen:[]};
reveal(album,2);
const [a,b]=album.offer;
keep(album,1);
if(album.copies[a.id] || !album.seen.includes(a.id) || album.copies[b.id][0]!==b) throw Error('Elección incorrecta');
for(let i=0;i<5;i++){ album.offer=[{...b}]; keep(album,0); }
if(album.copies[b.id].length!==5 || !album.offer.length) throw Error('Límite de copias');
keep(album,0,3);
if(album.copies[b.id].length!==5 || album.offer.length) throw Error('Descarte');

if(new Set(pool.map(c=>c.id)).size!==8) throw Error("Revisar el catálogo de prueba");
// Cada victoria individual equivale a una unidad. Las curvas solo se usan aquí.
const curves = {
  lenta: [1,3,5,7,9,11,13,15,17,19],
  media: [1,2,3,4,6,8,10,12,14,17],
  rápida: [1,2,3,4,5,6,8,10,12,14,16,18],
};
const level = (xp:number, curve=curves.media) => 5 + curve.filter(n=>xp>=n).length;
const routes = {
  directa: 'Z1 Z2 Z3 Z4 Z5 Z5c Z6 Z7',
  sinDos: 'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5f Z6b Z6 Z7',
  completa: 'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5 Z5b Z5 Z5e Z5f Z6b Z6 Z7',
};
const teams:Record<string,number[]> = {};
for(const [name,path] of Object.entries(routes)) {
  const route=path.split(' ');
  const done=new Set<string>();
  const xp=[0];
  const log=[];
  for(const [i,id] of route.entries()) {
    if(i && !doorsOf(map,route[i-1]).some(d=>d.to===id)) throw Error('Ruta inválida '+id);
    if(done.has(id)) continue;
    done.add(id);
    log.push(id+' '+xp.map(n=>level(n)).join('/'));
    if(id==='Z7') teams[name]=xp.map(n=>level(n));
    if(id==='Z5b') teams.alfa=xp.map(n=>level(n));
    if(id==='Z7') console.log(name,xp[0],Object.values(curves).map(c=>level(xp[0],c)));
    const wins = name!=='completa' && id==='Z5' ? 0 : levels[id].length;
    xp.forEach((n,j)=>xp[j]=n+wins*(j===0?1:0.5));
    if(['Z3','Z5e','Z5b'].includes(id)) xp.push(0);
  }
  console.log(log.join(' | '));
}

// Duelo de referencia. Los compañeros son sustitutos del plantel jugable.
// El enemigo conserva la vida entre relevos. Se prueban equipos descansados.
function test(team:number[],boost:number,alpha=false) {
  let wins=0;
  const n=9000;
  for(let i=0;i<n;i++) {
    const enemy = getCreature('creddie');
    const boss = createFighter(enemy,levels[alpha?'Z5b':'Z7'][0],rollIVs(rng));
    if(boost){
      boss.hp=boss.maxHp=Math.round(boss.maxHp*boost);
      const s=enemy.stats;
      boss.data={...enemy,stats:{hp:s.hp,attack:s.attack*1.15,defense:s.defense*1.15,speed:s.speed*1.15}};
    }
    for(const [j,lvl] of team.entries()) {
      const player=CREATURES[(i+j*4)%CREATURES.length];
      const battle=new Battle(player,enemy,rng);
      Object.assign(battle.player,createFighter(player,lvl,rollIVs(rng)));
      Object.assign(battle.enemy,boss);
      for(let turn=0;!battle.isOver && turn<100;turn++) battle.playTurn(battle.chooseMove('player'),battle.chooseMove('enemy'));
      if(battle.winner==='player'){wins++;break;}
      if(!battle.isOver || battle.enemy.hp<=0) break;
      Object.assign(boss,battle.enemy);
    }
  }
  return (100*wins/n).toFixed(1);
}
for(const [name,team] of Object.entries(teams)) {
  console.log(name, team, 'normal / +40% / +50%', [0,1.4,1.5].map(b=>test(team,b,name==='alfa')));
}

// Prueba de desgaste: sin objetos, sin cambios voluntarios. La hoguera restaura al equipo.
// Cada rival ordinario se sustituye por una especie jugable, sin alterar sus estadísticas.
for(const [fraction,initial] of [[1,1],[0.5,1],[0.3,1],[0.5,3]]) for(const [name,path] of Object.entries(routes)) {
  const attempts = 9000;
  const counts: Record<string,number[]> = {};
  for(let i=0;i<attempts;i++) {
    function recruit(index:number) {
      return { data:CREATURES[index], ivs:rollIVs(rng), xp:0, lost:0 };
    }
    const team=Array.from({length:initial},(_,j)=>recruit((i+j*4)%CREATURES.length));
    let failed=false;
    for(const id of new Set(path.split(' '))) {
      if(id==='Z4b'||id==='Z6b') for(const p of team) p.lost=0;
      const count=counts[id]??=[0,0];
      count[0]++;
      if(id!=='Z5'||name==='completa') for(const lvl of levels[id]) {
        const special=id==='Z7'||id==='Z5b';
        const data=special?getCreature('creddie'):CREATURES[Math.floor(rng()*CREATURES.length)];
        const foe=createFighter(data,lvl,rollIVs(rng));
        if(!special && id!=='Z4' && id!=='Z6') foe.hp=foe.maxHp=Math.round(foe.maxHp*fraction);
        if(special) {
          foe.hp=foe.maxHp=Math.round(foe.maxHp*1.5);
          const s=data.stats;
          foe.data={...data,stats:{hp:s.hp,attack:s.attack*1.15,defense:s.defense*1.15,speed:s.speed*1.15}};
        }
        let won=false;
        for(const member of team) {
          if(member.lost===Infinity) continue;
          const b=new Battle(member.data,data,rng);
          Object.assign(b.player,createFighter(member.data,level(member.xp),member.ivs));
          b.player.hp-=member.lost;
          Object.assign(b.enemy,foe);
          for(let turn=0;!b.isOver&&turn<100;turn++) b.playTurn(b.chooseMove('player'),b.chooseMove('enemy'));
          member.lost=b.player.hp>0?b.player.maxHp-b.player.hp:Infinity;
          if(b.winner==='player'){
            won=true;
            for(const p of team) p.xp+=p===member?1:0.5;
            break;
          }
          if(!b.isOver||b.enemy.hp<=0) break;
          Object.assign(foe,b.enemy);
        }
        if(!won){ failed=true; break; }
      }
      if(failed) break;
      count[1]++;
      if(team.length<squadLimit && ['Z3','Z5e','Z5b'].includes(id)) team.push(recruit(Math.floor(rng()*CREATURES.length)));
    }
  }
  console.log(fraction,initial,name,Object.entries(counts).map(([z,[n,w]])=>z+' '+w+'/'+n).join(' | '));
}
