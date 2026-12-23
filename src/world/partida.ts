import { Battle, createFighter, type Fighter, type Rng, type BattleEvent } from '../battle/Battle';
import { getCreature, type CreatureData } from '../data/creatures';
import { rollIVs } from '../data/individuals';
import { byId, maxCopies, drawWild, drawPack, type Collection, type Copy } from '../data/sobres';
import { learnableAt, LEARN_RULES, movesBetween } from '../data/learnsets';
import { getMove, isDamaging, MOVES, type MoveData } from '../data/moves';
import { alphaMoves, bossMoves, adventure, encounters, settings, lineup, bossBoost, levelAt, thresholds, xpRules, evolutions, minLevel, startLevel, squadLimit, leader } from '../data/trigales';
import { RANKS, type Rank } from '../data/abilities';
import { RANK_RULES, rankIndex, rankMul, rankOf } from '../data/ranks';
import type { Dir } from './DirectionInput';

export type Member = { copy:Copy; xp:number; fighter:Fighter; later?:true }; // later: ha dicho «Ahora no» en esta vuelta
export type Encounter = { key:string; kind:string; foes:Fighter[]; turn:number; switching?:boolean };
export type Run = {
  team: Member[]; active:number; done:string[]; visited:string[];
  zone:string; entry?:string; pos?:{x:number;y:number;facing:Dir};
  pending:Copy[]; pack?:{key:string;size:1|2;offers:Copy[]};
  items:{pocion:number;revivir:number};
  wildIds?: Record<string,string>;
  fight?: Encounter; notice?:string;
  xpScale?:2; // sin él, la vuelta es de cuando cada victoria daba 1 punto
};
export type Profile = {
  album:Collection; starter?:Copy; run?:Run; wins:number; sales:Copy[];
  ending?:'win'|'loss'; secured:number; lost:number;
  ranks:Record<string,number>; // puntos de rango de cada especie
  rose?:{id:string;from:Rank}[]; // subidas de rango que aún no se han enseñado
  evolving?:Copy[]; // al completar el mapa: copias que aún pueden dar su carta evolucionada
};
export const emptyProfile = ():Profile => ({
  album:{seen:[],copies:{},offer:[]},wins:0,sales:[],secured:0,lost:0,ranks:{},
});

/** Completar el mapa por primera vez es vencer a Creddie, así que también vale para partidas anteriores. */
export const isFreed = (p:Profile) => p.wins>0;

/** El jefe final pasa a ser el entrenador de Fera cuando Creddie ya está libre. */
export function finalBoss(p:Profile,props:Props):Props {
  if(props.tipo!=='jefe' || !isFreed(p)) return props;
  return {...props,tipo:'lider',niveles:leader.team.map(([,level])=>level).join(',')};
}

/** Pasa la experiencia antigua a la nueva: mismo nivel y la misma parte de la barra. */
function convertXp(xp:number) {
  const old=[0,1,2,3,3.5,4,5,9,12,14,16];
  const stops=[0,...thresholds];
  const i=old.filter(n=>n<=xp).length-1;
  if(i===old.length-1) return stops[i];
  return Math.floor(stops[i]+(xp-old[i])/(old[i+1]-old[i])*(stops[i+1]-stops[i]));
}

/** Pone al día una partida guardada con una versión anterior del juego. */
export function upgrade(p:Profile):Profile {
  const r=p.run;
  p.ranks??={};
  // Los ataques se guardan enteros: se refrescan con los números actuales.
  for(const f of [...r?.team.map(m=>m.fighter)??[],...r?.fight?.foes??[]]) f.moves=f.moves.map(m=>MOVES[m.id]??m);
  if(r && !r.xpScale) {
    for(const m of r.team) m.xp=convertXp(m.xp);
    r.xpScale=2;
  }
  return p;
}

export function species(id:string): CreatureData {
  if(id==='pyrewt') return {...getCreature('magmanis'),id,name:'Pyrewt'};
  return adventure.find(c=>c.id===id) ?? getCreature(id);
}

export const rankFor=(p:Profile,id:string):Rank=>rankOf(p.ranks[id]??0);

function dataFor(id:string,shiny:boolean,rank:Rank) {
  const data = species(id);
  const stats = {...data.stats};
  for(const key of Object.keys(stats) as (keyof typeof stats)[]) stats[key]*=(shiny?1.1:1)*rankMul(rank);
  return {...data,stats};
}

export function recruit(copy:Copy,rank:Rank='D'):Member {
  return {copy,xp:0,fighter:{...createFighter(dataFor(copy.id,copy.shiny,rank),startLevel,copy.iv),rank}};
}

/** Pone al equipo su rango actual, con la misma parte de vida. Nunca en mitad de un combate. */
export function refreshRanks(p:Profile) {
  if(!p.run || p.run.fight) return;
  for(const m of p.run.team) {
    const f=m.fighter;
    const rank=rankFor(p,f.data.id);
    if(rank===(f.rank??'D')) continue;
    const next=createFighter(dataFor(f.data.id,m.copy.shiny,rank),f.level,f.ivs);
    m.fighter={...f,rank,data:next.data,maxHp:next.maxHp,hp:f.hp>0?Math.max(1,Math.round(next.maxHp*f.hp/f.maxHp)):0};
  }
}

function setPoints(p:Profile,id:string,points:number,tell:boolean) {
  const from=rankFor(p,id);
  p.ranks[id]=points;
  if(tell && rankFor(p,id)!==from && !p.rose?.some(r=>r.id===id)) (p.rose??=[]).push({id,from});
}

/** Suma puntos a una especie. Su evolución la sigue, como mucho, un rango por debajo. */
export function addRankPoints(p:Profile,id:string,amount:number) {
  setPoints(p,id,(p.ranks[id]??0)+amount,true);
  const into=evolutions[id]?.into;
  if(!into) return;
  const floor=RANK_RULES.need[RANKS[Math.max(0,rankIndex(rankFor(p,id))-1)]];
  if((p.ranks[into]??0)<floor) setPoints(p,into,floor,!!p.album.copies[into]?.length || !!p.run?.team.some(m=>m.fighter.data.id===into));
}

/** Puntos que da transformar esa copia. Sin puntos, no se puede: es la última o está en el equipo. */
export function transformValue(p:Profile,id:string,index:number) {
  const copies=p.album.copies[id]??[];
  const copy=copies[index];
  if(!copy || copies.length<2 || p.run?.team.some(m=>m.copy.id===id && same(m.copy,copy))) return 0;
  return RANK_RULES.card[byId.get(id)!.rarity]??0;
}

export function transform(p:Profile,id:string,index:number) {
  const value=transformValue(p,id,index);
  if(!value) return 0;
  p.album.copies[id].splice(index,1);
  addRankPoints(p,id,value);
  refreshRanks(p);
  return value;
}

function see(p:Profile,id:string) {
  if(!p.album.seen.includes(id)) p.album.seen.push(id);
}

export function startRun(p:Profile, id:string, extras:Copy[], rng:Rng=Math.random) {
  if(p.run) return;
  if(!p.starter) {
    p.starter={id,iv:rollIVs(rng),shiny:false};
    p.album.copies[id]=[p.starter];
    see(p,id);
  }
  const starter=p.album.copies[id][0];
  const copies=[starter,...extras].filter((c,i,all)=>minLevel(c.id)<=startLevel && all.findIndex(other=>other.id===c.id)===i).slice(0,squadLimit);
  p.ending=undefined;
  p.secured=0;
  p.lost=0;
  p.evolving=undefined;
  p.run={xpScale:2,wildIds:rollWild(rng),team:copies.map(c=>recruit(c,rankFor(p,c.id))),active:0,done:[],visited:[],zone:'Z1',pending:[],items:{pocion:0,revivir:0}};
}

function rollWild(rng:Rng) {
  return Object.fromEntries(Object.keys(encounters).filter(k=>k.includes('/borron_')).map(k=>[k, drawWild(rng)]));
}

export function prepareWild(run:Run) {
  // En partidas anteriores mantenemos las especies ya vistas y sorteamos las zonas pendientes.
  if (!run.wildIds) {
    run.wildIds=rollWild(Math.random);
    for(const k of Object.keys(run.wildIds)) {
      if(run.visited.includes(k.split('/')[0])) run.wildIds[k]=lineup(k,1)[0];
    }
  }
}

export function wildAt(run:Run,key:string) {
  return run.wildIds?.[key] ?? lineup(key,1)[0];
}

export function abandonRun(p:Profile) {
  p.lost=p.run?.pending.length??0;
  p.run=undefined;
  p.ending=undefined;
}

export function openPack(p:Profile,key:string,size:1|2,rng:Rng=Math.random) {
  const r=p.run!;
  if(r.done.includes(key)||r.pack) return;
  const offers=drawPack(size,rng,isFreed(p));
  for(const c of offers) see(p,c.id);
  r.pack={key,size,offers};
}

export function canJoin(r:Run,copy:Copy) {
  return r.team.length<squadLimit && !r.team.some(m=>m.fighter.data.id===copy.id);
}

export function chooseCard(p:Profile,index:number) {
  const r=p.run!;
  const pack=r.pack;
  if(!pack || !pack.offers[index]) return;
  const copy=pack.offers[index];
  r.pending.push(copy);
  r.done.push(pack.key);
  r.pack=undefined;
  if(canJoin(r,copy)) r.team.push(recruit(copy,rankFor(p,copy.id)));
}

export function restore(r:Run) {
  for(const {fighter:f} of r.team) {
    f.hp=f.maxHp;
    f.status=null;
    f.sleepTurns=0;
  }
}

export function restAtAlpha(r:Run) {
  if(r.zone!=='Z5b'||r.done.includes('descanso-alfa')) return false;
  restore(r);
  r.done.push('descanso-alfa');
  return true;
}

export function camp(p:Profile,key:string) {
  const r=p.run!;
  if(r.done.includes(key)) return;
  restore(r);
  r.done.push(key);
  secure(p);
}

export function excess(p:Profile) {
  return Object.values(p.album.copies).find(list=>list.length>maxCopies);
}

export function reserveSale(p:Profile,index:number) {
  const copies=excess(p);
  if(!copies?.[index]) return;
  p.sales.push(...copies.splice(index,1));
}

const same=(a:Copy,b:Copy)=>a.shiny===b.shiny && JSON.stringify(a.iv)===JSON.stringify(b.iv);
const ownedCopy=(p:Profile,copy:Copy)=>p.album.copies[copy.id]?.find(c=>same(c,copy));

/** Una copia solo da una carta evolucionada, aunque evolucione en cada vuelta. */
export function owesCard(p:Profile,copy:Copy) {
  const into=evolutions[copy.id]?.into;
  return !!into && !ownedCopy(p,copy)?.evolved && !p.run?.pending.some(c=>c.id===into && same(c,copy));
}

export const evolvedCopy=(copy:Copy,level:number):Copy=>({id:evolutions[copy.id].into,iv:{...copy.iv},shiny:copy.shiny,level});

/** Criaturas del equipo que evolucionan tras esta victoria. En la última del mapa esperan a subir al nivel máximo. */
export function readyToEvolve(r:Run,gains:ReturnType<typeof growth>) {
  const fight=r.fight!;
  if((fight.kind==='jefe'||fight.kind==='lider') && fight.foes.length===1) return [];
  const present=new Set(r.team.map(m=>m.fighter.data.id));
  return r.team.flatMap((m,i)=>{
    const next=evolutions[m.fighter.data.id];
    if(!next || m.later || gains[i].level<next.level || present.has(next.into)) return [];
    present.add(next.into);
    return [i];
  });
}

/** Ataques que la forma nueva ya debería saber y la anterior no aprende. */
export function evolutionMoves(id:string,level:number) {
  const before=learnableAt(id,level);
  return learnableAt(evolutions[id].into,level).filter(m=>!before.includes(m)).map(getMove);
}

/** Ocupa el mismo sitio, con su nivel, sus ataques y la misma parte de vida. */
function evolve(p:Profile,m:Member) {
  const f=m.fighter;
  const {into}=evolutions[f.data.id];
  const rank=rankFor(p,into);
  const next=createFighter(dataFor(into,m.copy.shiny,rank),f.level,f.ivs);
  if(owesCard(p,m.copy)) p.run!.pending.push(evolvedCopy(m.copy,f.level));
  see(p,into);
  m.fighter={...f,rank,data:next.data,maxHp:next.maxHp,hp:f.hp>0?Math.max(1,Math.round(next.maxHp*f.hp/f.maxHp)):0};
}

/** Al completar el mapa: la carta nueva va directa al álbum. */
export function evolveCard(p:Profile,accept:boolean) {
  const copy=p.evolving?.shift();
  if(!p.evolving?.length) p.evolving=undefined;
  if(!copy || !accept) return;
  const card=evolvedCopy(copy,levelAt(Infinity));
  (p.album.copies[card.id]??=[]).unshift(card);
  see(p,card.id);
  p.secured++;
  const original=ownedCopy(p,copy);
  if(original) original.evolved=true;
}

export function secure(p:Profile) {
  const r=p.run!;
  for(const copy of r.pending) {
    const list=p.album.copies[copy.id]??=[];
    list.unshift(copy);
    p.secured++;
  }
  // La original queda marcada cuando su carta evolucionada ya está a salvo.
  for(const copy of r.pending) {
    const from=Object.keys(evolutions).find(id=>evolutions[id].into===copy.id);
    const original=from && ownedCopy(p,{...copy,id:from});
    if(original) original.evolved=true;
  }
  r.pending=[];
}

export function switchTo(r:Run,i:number) {
  if(!r.team[i]?.fighter.hp || i===r.active) return false;
  r.team[r.active].fighter.stages={attack:0,defense:0,speed:0};
  r.active=i;
  return true;
}

export function battleFor(r:Run,rng:Rng=Math.random) {
  const player=r.team[r.active].fighter;
  const enemy=r.fight!.foes[0];
  const b=new Battle(player.data,enemy.data,rng,{player:player.ivs,enemy:enemy.ivs});
  Object.assign(b.player,player);
  Object.assign(b.enemy,enemy);
  return b;
}

/** Las dos ya están en el campo: actúan las habilidades de entrada y queda guardado que han actuado. */
export function arrive(r:Run,b:Battle) {
  const events=b.enter();
  r.team[r.active].fighter=b.player;
  r.fight!.foes[0]=b.enemy;
  return events;
}

/** Experiencia que da un rival a quien lo vence. */
export function reward(foe: Fighter, kind: string, rank: keyof typeof xpRules.rank = 'D') {
  const rarity = xpRules.rarity[byId.get(foe.data.id)?.rarity ?? 'comun'] ?? 1;
  return Math.round(xpRules.base * foe.level * rarity * xpRules.rank[rank] * (kind === 'alfa' ? xpRules.alpha : 1));
}

export function growth(team: Member[], active: number, won: number) {
  return team.map(({fighter, xp}, i) => {
    const amount = i === active ? won : Math.round(won * xpRules.team);
    const level = levelAt(xp + amount);
    const moves = [...fighter.moves];
    const learned = movesBetween(fighter.data.id, fighter.level, level).map(getMove);
    return { amount, xp: xp + amount, level, moves, learned };
  });
}

/** Orden en pantalla: el líder primero y detrás los demás. */
export function teamOrder(r:Run) {
  return [r.active,...r.team.map((_,i)=>i).filter(i=>i!==r.active)];
}

/** Fuera de combate, dos criaturas intercambian su sitio. La primera es la líder y necesita tener vida. */
export function canSwap(r:Run,a:number,b:number) {
  if(r.fight || a===b || !r.team[a] || !r.team[b]) return false;
  const first=a===r.active?b:b===r.active?a:r.active;
  return r.team[first].fighter.hp>0;
}
export function swapPlaces(r:Run,a:number,b:number) {
  if(!canSwap(r,a,b)) return false;
  r.team=teamOrder(r).map(i=>r.team[i===a?b:i===b?a:i]);
  r.active=0;
  return true;
}

/** Todo lo que puede llevar ahora: lo que ha podido aprender hasta su nivel y lo que ya sabe. */
export function teachable(f:Fighter):MoveData[] {
  return [...new Set([...learnableAt(f.data.id,f.level),...f.moves.map(m=>m.id)])].map(getMove);
}

/** Cambia los ataques de una criatura fuera de combate. Hace falta al menos uno que haga daño. */
export function teach(r:Run,i:number,ids:string[]) {
  const f=r.team[i]?.fighter;
  if(!f || r.fight || !ids.length || ids.length>LEARN_RULES.maxKnown || new Set(ids).size!==ids.length) return false;
  const options=teachable(f);
  const moves=ids.map(id=>options.find(m=>m.id===id));
  if(!moves.every(m=>!!m) || !moves.some(m=>isDamaging(m))) return false;
  f.moves=moves;
  return true;
}

export type TurnChoices = { gains?: ReturnType<typeof growth>; replacement?: number; evolve?: number[]; later?: number[] };

function gain(m:Member, choice: ReturnType<typeof growth>[number]) {
  m.xp = choice.xp;
  const f=m.fighter;
  f.moves=choice.moves;
  if(choice.level===f.level) return;
  const next=createFighter(f.data,choice.level,f.ivs);
  if(f.hp>0) f.hp+=next.maxHp-f.maxHp;
  f.maxHp=next.maxHp;
  f.level=choice.level;
}

/** Tras cada turno, tanto en el juego como en el simulador. */
export function finishTurn(p:Profile,b:Battle,events:BattleEvent[], choices:TurnChoices) {
  const r=p.run!;
  const fight=r.fight!;
  r.team[r.active].fighter=b.player;
  if((fight.kind==='jefe'||fight.kind==='alfa') && events.some(e=>e.kind==='use' && e.side==='enemy' && e.move.heal)) {
    b.enemy.moves=b.enemy.moves.filter(m=>!m.heal);
  }
  fight.foes[0]=b.enemy;
  fight.turn++;
  if(!b.isOver) return 'turn';
  if(b.winner==='player') {
    addRankPoints(p,b.player.data.id,RANK_RULES.win[fight.kind]??0); // se guardan aunque luego se pierda
    fight.foes.shift();
    const gains = choices.gains!;
    r.team.forEach((m,i)=>gain(m,gains[i]));
    for(const i of choices.evolve??[]) evolve(p,r.team[i]);
    for(const i of choices.later??[]) r.team[i].later=true;
  }
  if(b.player.hp<=0) {
    if(!r.team.some(m=>m.fighter.hp>0)) {
      p.lost=r.pending.length;
      p.run=undefined;
      p.ending='loss';
      return 'loss';
    }
    if(choices.replacement === undefined || !switchTo(r,choices.replacement)) throw Error('Falta elegir una criatura viva');
  }
  if(fight.foes.length) {
    see(p,fight.foes[0].data.id);
    return 'relay';
  }
  for(const m of r.team) m.fighter.stages={attack:0,defense:0,speed:0};
  r.done.push(fight.key);
  r.fight=undefined;
  refreshRanks(p);
  const lead=r.team[r.active].fighter;
  r.notice='¡Victoria!  '+lead.data.name+' · Nv. '+lead.level+' · '+lead.hp+'/'+lead.maxHp+' PS';
  if(fight.kind==='jefe' || fight.kind==='lider') {
    secure(p);
    const top=levelAt(Infinity);
    for(const {copy} of r.team) {
      const next=evolutions[copy.id];
      for(const owned of [ownedCopy(p,copy),next && ownedCopy(p,{...copy,id:next.into})]) if(owned) owned.level=top;
    }
    const waiting=r.team.map(m=>m.copy).filter(c=>top>=evolutions[c.id]?.level && owesCard(p,c));
    p.evolving=waiting.length?waiting:undefined;
    p.wins++;
    p.ending='win';
    p.run=undefined;
    return 'win';
  }
  return 'map';
}

export type Props = Record<string,string|number|boolean>;

export function beginFight(p:Profile,key:string,source:Props,rng:Rng=Math.random) {
  const r=p.run!;
  if(r.fight || r.done.includes(key)) return;
  const props=finalBoss(p,source);
  const kind=String(props.tipo);
  const levels=props.niveles ? String(props.niveles).split(',').map(Number) : Array<number>(Number(props.criaturas??1)).fill(Number(props.nivel));
  const ids=kind==='borron' ? [wildAt(r,key)] : kind==='lider' ? leader.team.map(([id])=>id) : lineup(key,levels.length);
  const foes=levels.map((level,i)=>{
    const data=species(ids[i]);
    const f=createFighter(data,level,rollIVs(rng));
    const s=data.stats;
    if(kind==='alfa') f.moves=alphaMoves.map(getMove);
    if(kind==='jefe') f.moves=bossMoves.map(getMove);
    if(kind==='jefe'||kind==='alfa') {
      const k=bossBoost.stats;
      f.data={...data,stats:{hp:s.hp,attack:s.attack*(kind==='jefe'?bossBoost.bossAttack:k),defense:s.defense*k,speed:s.speed*k}};
      f.maxHp=Math.round(f.maxHp*(kind==='alfa'?bossBoost.alphaHp:bossBoost.hp));
    } else if(kind==='lider') {
      const k=leader.boost.stats;
      f.data={...data,stats:{hp:s.hp,attack:s.attack*k,defense:s.defense*k,speed:s.speed*k}};
      f.maxHp=Math.round(f.maxHp*leader.boost.hp);
    } else if(kind==='borron') {
      f.maxHp=Math.max(1,Math.round(f.maxHp*settings.inkHp));
    }
    f.hp=f.maxHp;
    return f;
  });
  for(const {fighter:f} of r.team) { // los usos y las habilidades se recuperan en cada combate
    delete f.used;
    delete f.memo;
  }
  r.fight={key,kind,foes,turn:1};
  see(p,foes[0].data.id);
}

export function useItem(r:Run,item:'pocion'|'revivir',i:number) {
  const f=r.team[i]?.fighter;
  if(!f || r.fight || !r.items[item]) return false;
  if(item==='revivir'?f.hp>0:f.hp===0 || f.hp===f.maxHp) return false;
  r.items[item]--;
  f.hp=Math.min(f.maxHp,f.hp+Math.ceil(f.maxHp*settings[item]));
  return true;
}
