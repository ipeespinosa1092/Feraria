import type Phaser from 'phaser';
import { byId, maxCopies, type Copy } from '../data/sobres';
import { starters, squadLimit, levelAt, startLevel, minLevel } from '../data/trigales';
import { getMove, isDamaging, type MoveData } from '../data/moves';
import { TYPES } from '../data/types';
import { LEARN_RULES } from '../data/learnsets';
import { BATTLE_UI } from '../data/battleConfig';
import { rankFor, transform, transformValue, evolveCard, evolvedCopy, isFreed, canJoin, abandonRun, sell, sellValue, excess, useItem, chooseCard, species, startRun, teach, teachable, canSwap, swapPlaces, teamOrder, type Profile, type Run } from '../world/partida';
import { profile, save, resetAdventure, loadCopy, previousCopy } from '../world/guardado';
import { readCopy, writeCopy, type Backup } from '../world/copia';
import { ABILITY_RANKS, ABILITIES, abilityIds, type Rank } from '../data/abilities';
import { rankIndex } from '../data/ranks';
import { face, flip, flipper, openAlbum, rankInfo, stats, valuable, wrapper } from './album';
import './aventura.css';
import { playOpening } from './apertura';
import { evolutionStage, playEvolution } from './evolucion';

export const button=(id:string,label:string,off=false)=>'<button data-go="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>';
const picture=(id:string)=>'<img src="assets/ilustraciones/'+id+'.png" alt="">';
type View = {title:string;body:string;foot:string;hint?:string;style?:string};
type Click = (id:string,close:()=>void,refresh:()=>void)=>void;

export function panel(scene:Phaser.Scene,view:()=>View,click:Click,escape?:string) {
  const d=document.createElement('dialog');
  d.className='collection adventure';
  const scenes=[scene];
  if(scene.scene.key==='ZoneHud') scenes.push(scene.scene.get('Zone'));
  function enable(on:boolean) {
    for(const s of scenes) {
      s.input.enabled=on;
      if(s.input.keyboard) s.input.keyboard.enabled=on;
    }
  }
  enable(false);
  document.body.append(d);
  function close() {
    d.close();
    d.remove();
    enable(true);
    scene.events.off('shutdown',close);
  }
  scene.events.once('shutdown',close);
  function refresh() {
    const v=view();
    d.innerHTML='<header><strong>LOS TRIGALES</strong><h2>'+v.title+'</h2><span>'+(v.hint??'')+'</span></header>'+
      '<section class="'+(v.style??'')+'">'+v.body+'</section><footer>'+v.foot+'</footer>';
    d.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
  }
  d.oncancel=e=>e.preventDefault();
  d.onkeydown=e=>{
    e.stopPropagation();
    if(e.repeat && (e.code==='KeyC'||e.code==='KeyX')) return;
    if(e.code==='KeyC') { d.querySelector<HTMLButtonElement>('button:focus')?.click(); return; }
    if (e.repeat && (e.key==='Enter' || e.key===' ')) e.preventDefault();
    if (e.key.startsWith('Arrow')) {
      const choices = [...(d.querySelector('.member-pop')??d).querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      const index = choices.indexOf(document.activeElement as HTMLButtonElement);
      const step = e.key==='ArrowRight' || e.key==='ArrowDown' ? 1 : -1;
      const grid=d.querySelectorAll('.shortcuts button');
      if(grid.length===4 && index>=0){
        const next=e.key==='ArrowDown' ? [2,3,4,4,0] : e.key==='ArrowUp' ? [4,4,0,1,2] : [1,0,3,2,4];
        choices[next[index]]?.focus();
      } else choices[(index+step+choices.length)%choices.length]?.focus();
      e.preventDefault();
    }
    if((e.key==='Escape'||e.code==='KeyX') && escape) { e.preventDefault(); click(escape,close,refresh); }
  };
  d.onclick=e=>{
    const b=(e.target as Element).closest('button');
    if(b?.dataset.flip!==undefined) flip(d);
    if(b?.dataset.go) click(b.dataset.go,close,refresh);
  };
  d.showModal();
  refresh();
}

function showCollection(refresh:()=>void) {
  openAlbum(()=>{save();refresh();},profile());
}

export function newGamePanel(scene:Phaser.Scene,cancel=()=>{}) {
  let error=false;
  panel(scene,()=>({
    title:'¿Empezar de cero?',
    body:'<div class="summary"><h3>Volverás a elegir inicial</h3><p>Se borrarán la vuelta actual, el equipo, todas las cartas del álbum de la aventura, los tokens, las victorias y los desbloqueos de este navegador.</p><p><b>Esta acción no se puede deshacer.</b></p>'+(error?'<p>No se pudo guardar el cambio. Tu partida sigue intacta.</p>':'')+'</div>',
    foot:button('cancel','Cancelar')+button('erase','Borrar partida y elegir inicial'),
  }),(id,close,refresh)=>{
    if(id==='cancel'){close();cancel();return;}
    if(!resetAdventure()){error=true;refresh();return;}
    close();
    if(scene.scene.key==='ZoneHud') scene.scene.stop('Zone');
    if(scene.scene.key==='MapMenu') scene.scene.restart({prepareRun:true});
    else scene.scene.start('MapMenu',{prepareRun:true});
  },'cancel');
}

function describe(p:Profile,date?:string) {
  if(!p.starter) return '<p>Sin partida empezada</p>';
  const cards=Object.values(p.album.copies).reduce((n,list)=>n+list.length,0);
  return (date?'<p>'+new Date(date).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'})+'</p>':'')+
    '<p>Inicial · '+species(p.starter.id).name+'</p><p>Cartas aseguradas · '+cards+'</p><p>Victorias · '+p.wins+'</p><p>Tokens · '+(p.tokens??0).toLocaleString('es-ES')+'</p>'+
    '<p>'+(p.run?'Vuelta a medias · equipo de '+p.run.team.length:'Sin vuelta a medias')+'</p>';
}

/** Archivo de texto: los móviles dejan compartir .txt, pero no .json. */
function copyFile() {
  const now=new Date();
  const pad=(n:number)=>String(n).padStart(2,'0');
  const name='feraria-'+[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-')+'-'+pad(now.getHours())+pad(now.getMinutes())+'.txt';
  return new File([writeCopy(profile(),now.toISOString())],name,{type:'text/plain'});
}

export function backupPanel(scene:Phaser.Scene,cancel=()=>{}) {
  let note='';
  let chosen:Backup|undefined;
  const started=!!profile().starter;
  const share=started && matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({files:[copyFile()]});
  panel(scene,()=>{
    if(chosen) return {title:'¿Cargar esta copia?',style:'backup',
      body:'<div class="versions"><div><h3>Partida actual</h3>'+describe(profile())+'</div><div class="incoming"><h3>La copia</h3>'+describe(chosen.profile,chosen.date)+'</div></div>'+
        '<p>La copia sustituye tu partida actual.'+(started?' Podrás volver a ella con «Recuperar la anterior».':'')+'</p>'+(note?'<p class="note" role="status">'+note+'</p>':''),
      foot:button('back','Cancelar')+button('load','Cargar copia')};
    const old=previousCopy();
    return {title:'Copia de seguridad',style:'backup',
      body:'<p>Guarda tu partida en un archivo para no perderla o para seguir en otro aparato.</p><div class="actions">'+
        (share?button('share','Compartir copia'):'')+button('download',share?'Descargar copia':'Guardar copia',!started)+button('pick','Cargar una copia')+
        (old?button('previous','Recuperar la anterior'):'')+'</div>'+
        '<p class="note" role="status">'+(note||(started?'':'Todavía no hay partida que guardar.'))+'</p>',
      foot:button('back','Volver')};
  },(id,close,refresh)=>{
    const say=(text:string)=>{note=text;refresh();};
    if(id==='back') {
      if(!chosen) {close();cancel();return;}
      chosen=undefined;
      return say('');
    }
    if(id==='share') {
      navigator.share({files:[copyFile()]}).then(()=>say('Copia compartida.'),()=>say('No se ha compartido. También puedes descargarla.'));
      return;
    }
    if(id==='download') {
      const file=copyFile();
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);
      link.download=file.name;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      return say('Copia creada: '+file.name+'. Búscala en Descargas.');
    }
    if(id==='pick') {
      const input=document.createElement('input');
      input.type='file';
      input.accept='.txt,text/plain';
      input.onchange=async ()=>{
        const file=input.files?.[0];
        if(!file) return;
        const copy=file.size>2e6?'Este archivo no es una copia de Feraria.':await file.text().then(readCopy,()=>'No se pudo leer el archivo.');
        if(typeof copy==='string') return say(copy+' Tu partida sigue igual.');
        chosen=copy;
        say('');
      };
      input.click();
      return;
    }
    if(id==='previous') {
      chosen=previousCopy();
      return say('');
    }
    if(id==='load' && chosen) {
      if(!loadCopy(chosen.profile)) return say('No se pudo guardar el cambio. Tu partida sigue igual.');
      close();
      if(scene.scene.key==='ZoneHud') scene.scene.stop('Zone');
      if(scene.scene.key==='MapMenu') scene.scene.restart();
      else scene.scene.start('MapMenu');
    }
  },'back');
}

export function restartPanel(scene:Phaser.Scene,cancel=()=>{}) {
  const p=profile();
  if(!p.run) return;
  const count=p.run.pending.length+(p.run.pack?1:0);
  panel(scene,()=>({
    title:'¿Reiniciar la vuelta?',
    body:'<div class="summary"><h3>Volverás al Sendero</h3><p>Conservas tu inicial y las cartas aseguradas del álbum.</p><p>Conservas los tokens. Perderás los niveles de esta vuelta, los objetos y las cartas sin asegurar ('+count+'). Los combates, sobres y hogueras volverán a estar disponibles.</p></div>',
    foot:button('cancel','Cancelar')+button('restart','Reiniciar vuelta')+button('zero','Partida nueva'),
  }),(id,close)=>{
    close();
    if(id==='cancel') return cancel();
    if(id==='zero') return newGamePanel(scene,()=>restartPanel(scene,cancel));
    abandonRun(p);
    save();
    if(scene.scene.key==='ZoneHud') scene.scene.stop('Zone');
    if(scene.scene.key==='MapMenu') scene.scene.restart({prepareRun:true});
    else scene.scene.start('MapMenu',{prepareRun:true});
  },'cancel');
}

export function prepare(scene:Phaser.Scene) {
  const p=profile();
  if(p.run) {
    scene.scene.start(p.run.fight?'Battle':'Zone',p.run.fight?{campaign:true}:{mapId:'mapa1'});
    return;
  }
  let lead=p.starter?.id??'';
  const extras=new Set<string>();
  function options() {
    if(!p.starter) return starters;
    return Object.keys(p.album.copies).filter(id=>p.album.copies[id].length);
  }
  panel(scene,()=>{
    const body=options().map(id=>{
      const chosen=id===lead || extras.has(id);
      const c=species(id);
      const early=minLevel(id)>startLevel;
      return '<button data-go="'+id+'" class="member '+(chosen?'picked':'')+(early?' early':'')+'" '+(early?'disabled':'')+'>'+picture(id)+'<b>'+c.name+'</b><small>'+c.type+' · '+(early?'Desde nivel '+minLevel(id):id===lead?'Inicial':chosen?'En equipo':'Nv. '+startLevel)+'</small></button>';
    }).join('');
    return {title:p.starter?'Prepara tu equipo':'Elige tu inicial',body:'<div class="row">'+body+'</div>',
      hint:(lead?1+extras.size:0)+' / '+squadLimit,
      foot:button('cancel','Volver')+button('album','Mi álbum')+button('start',lead?'Empezar con '+species(lead).name:'Empezar',!lead)};
  },(id,close,refresh)=>{
    if(id==='cancel') return close();
    if(id==='album') return showCollection(refresh);
    if(id==='start' && lead) {
      startRun(p,lead,[...extras].map(key=>p.album.copies[key][0]));
      save();
      close();
      scene.scene.start('Zone',{mapId:'mapa1'});
      return;
    }
    if(!p.starter) lead=id;
    else if((id==='creddie'||id===p.starter.id) && id!==lead && !extras.has(id)) {
      if(extras.size<squadLimit-1) extras.add(lead);
      lead=id;
    }
    else if(extras.has(id)) extras.delete(id);
    else if(id!==lead && extras.size<squadLimit-1) extras.add(id);
    refresh();
  },'cancel');
}

// Centro del rostro y ancho de la ilustración en porcentajes de la tarjeta.
const portraits:Record<string,[number,number,number,string]>={
  pyrewt:[34,41,151,'#ff994a'], acornet:[43,45,148,'#99c965'],
  falkryo:[37,42,158,'#81baff'], rakkit:[34,31,135,'#bc9dc9'],
  chickling:[43,40,156,'#edc157'], glidelon:[37,37,163,'#b5d854'],
  bouldrino:[30,49,152,'#e1ac88'], axozap:[38,39,156,'#79daed'],
  cuprynx:[36,47,158,'#feda68'], leafis:[37,43,177,'#9cc96c'],
  capynap:[30,31,124,'#ffba94'], hopkit:[21,51,170,'#efaa78'], harrowhare:[24,41,205,'#d98a6c'],
  sheafy:[32,36,187,'#efca98'], tidlet:[32,43,218,'#7bd8ef'], creddie:[36,21,169,'#96abe0'],
};

/** El equipo, con el líder primero. Con `moving` se elige con quién cambia de sitio esa criatura. */
function portraitsPanel(r:Run,moving?:number,picked?:number) {
  const size=Math.min(32, (93-(r.team.length-1)*1.6)/(r.team.length+.25));
  return '<div class="squad" style="--size:'+size+'cqw">'+teamOrder(r).map(i=>{
    const {fighter:f,copy}=r.team[i];
    const lead=i===r.active;
    const [x,y,width,color]=portraits[f.data.id]??[45,38,120,'#96abe0'];
    const hp=f.hp/f.maxHp;
    const mark=f.status?BATTLE_UI.statusBadges[f.status].label:'';
    const paper=['axozap','cuprynx','glidelon','bouldrino','leafis','sheafy','tidlet','creddie'].includes(f.data.id);
    const off=moving!==undefined && !canSwap(r,moving,i);
    return '<div class="portrait-slot"><button data-go="'+i+'" class="portrait-card'+(lead?' lead':'')+(f.hp?'':' fallen')+(i===moving||i===picked?' moving':'')+'" style="--tone:'+color+'" '+(off?'disabled':'')+'>'+
      '<span class="crop"><img alt="" class="'+(paper?'paper ':'')+(copy.shiny?'shiny':'')+'" src="assets/ilustraciones/'+f.data.id+'.png" style="width:'+width+'%;transform:translate(-'+x+'%,-'+y+'%)"></span>'+
      '<b>'+f.data.name+'</b><small>Nv. '+f.level+'</small>'+
      (lead?'<em>Líder</em>':'')+(mark?'<i>'+mark+'</i>':'')+
      '<strong>'+f.hp+'/'+f.maxHp+' PS</strong><span class="life"><span style="width:'+100*hp+'%;background:'+(hp>.5?'#38a962':hp>.2?'#e9a225':'#dc5341')+'"></span></span></button></div>';
  }).join('')+'</div>';
}

const memberActions=[
  ['card','Carta','M6 3h12q1.500 0 1.500 1.500v15Q19.500 21 18 21H6q-1.500 0-1.500-1.500v-15Q4.500 3 6 3z M7.500 6h9v7h-9z M7.500 16h9M7.500 18.500h5'],
  ['moves','Ataques','M13.500 2L5 13.500h6L9.500 22 19 9.500h-6.500z'],
  ['move','Mover','M4 8h14M14.500 4.500L18 8l-3.500 3.500 M20 16H6M9.500 12.500L6 16l3.500 3.500'],
];

/** Menú pequeño que sale junto a la criatura tocada, sin salir de Equipo. */
const memberMenu=(r:Run)=>button('shut','').replace('<button','<button class="pop-shade" tabindex="-1" aria-label="Cerrar"')+
  '<div class="member-pop">'+memberActions.map(([key,label,path])=>button(key,
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label,key==='move'&&r.team.length<2)).join('')+'</div>';

/** Coloca el menú debajo de su criatura. Si no cabe, sube lo justo para no salirse. */
function placeMenu(index:number) {
  const section=document.querySelector<HTMLElement>('dialog.adventure section')!;
  const pop=section.querySelector<HTMLElement>('.member-pop')!;
  const card=section.querySelector<HTMLElement>('.portrait-card[data-go="'+index+'"]')!;
  const place=()=>{
    const s=section.getBoundingClientRect(),c=card.getBoundingClientRect();
    const left=c.left-s.left+(c.width-pop.offsetWidth)/2;
    pop.style.left=Math.max(6,Math.min(left,s.width-pop.offsetWidth-6))+'px';
    pop.style.top=Math.max(6,Math.min(c.bottom-s.top+8,s.height-pop.offsetHeight-6))+'px';
  };
  place();
  new ResizeObserver(place).observe(section);
}

/** Elegir los ataques de una criatura entre todos los que ha podido aprender. */
function teachPanel(scene:Phaser.Scene,r:Run,index:number,done:()=>void) {
  const f=r.team[index].fighter;
  const max=LEARN_RULES.maxKnown;
  const picked=f.moves.map(m=>m.id);
  let full=false;
  panel(scene,()=>{
    const harmless=!picked.some(id=>isDamaging(getMove(id)));
    return {title:'Ataques de '+f.data.name,style:'teach',hint:'Nv. '+f.level+' · '+picked.length+' / '+max,
      body:'<div class="knownMoves">'+teachable(f).map(m=>'<button data-go="'+m.id+'" '+typed(m)+' aria-pressed="'+picked.includes(m.id)+'">'+moveSummary(m)+'</button>').join('')+'</div>',
      foot:button('back','Cancelar')+'<span role="status">'+(harmless?'Necesita uno que haga daño':full?'Ya lleva '+max+'. Quita uno antes':'Elige hasta '+max)+'</span>'+button('save','Guardar',harmless)};
  },(id,close,refresh)=>{
    if(id==='back' || id==='save') {
      if(id==='save' && teach(r,index,picked)) save();
      close();
      done();
      return;
    }
    const at=picked.indexOf(id);
    full=at<0 && picked.length>=max;
    if(at>=0) picked.splice(at,1);
    else if(!full) picked.push(id);
    const top=document.querySelector('dialog .teach .knownMoves')!.scrollTop;
    refresh();
    document.querySelector('dialog .teach .knownMoves')!.scrollTop=top;
    document.querySelector<HTMLButtonElement>('dialog .teach [data-go="'+id+'"]')?.focus({preventScroll:true});
  },'back');
}

function members(r:Run,mode:string) {
  return '<div class="row">'+r.team.map(({fighter:f},i)=>{
    const selected=i===r.active;
    const disabled=mode==='cura'?!f.hp || !f.status:mode==='revivir'?f.hp>0:mode==='pocion'?!f.hp || f.hp===f.maxHp:!f.hp || selected;
    const status=f.status?' · '+BATTLE_UI.statusBadges[f.status].label:'';
    return '<button class="member '+(selected?'picked':'')+'" data-go="'+i+'" '+(disabled?'disabled':'')+'>'+
      picture(f.data.id)+'<b>'+f.data.name+'</b><small>Nv. '+f.level+status+'</small>'+
      '<progress value="'+f.hp+'" max="'+f.maxHp+'"></progress><span>'+f.hp+' / '+f.maxHp+' PS</span></button>';
  }).join('')+'</div>';
}

export function pickReplacement(scene: Phaser.Scene, run: Run): Promise<number> {
  return new Promise(resolve => {
    panel(scene, () => ({
      title: 'Elige a quién sacar',
      body: members(run, 'team'),
      foot: 'Solo pueden entrar las criaturas con vida.',
    }), (id, close) => {
      const index = Number(id);
      if (index === run.active || !run.team[index]?.fighter.hp) return;
      close();
      resolve(index);
    });
  });
}

/** Color del tipo de un ataque, para el fondo de su recuadro. */
const typed = (move: MoveData) => 'style="--type:#'+TYPES[move.type].color.toString(16).padStart(6,'0')+';--ink:'+TYPES[move.type].textColor+'"';

function moveSummary(move: MoveData) {
  const clean = (text: string) => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return '<b><img alt="" src="assets/tipos/'+move.type+'.png">'+clean(move.name)+'</b><span>'+move.type+' · Pot. '+(move.power || '—')+' · Prec. '+move.accuracy+'% · '+move.uses+' usos</span><small>'+clean(move.description)+'</small>';
}

export function learnPanel(scene: Phaser.Scene, name: string, moves: MoveData[], next: MoveData): Promise<number | null> {
  return new Promise(resolve => {
    let choice = -1;
    panel(scene, () => ({
      title: name+' quiere aprender '+next.name,
      style: 'learn',
      body: '<div class="newMove" '+typed(next)+'><strong>Nuevo ataque</strong>'+moveSummary(next)+'</div>'+
        '<div class="knownMoves">'+moves.map((move,i) =>
          '<button data-go="'+i+'" '+typed(move)+' aria-pressed="'+(choice===i)+'">'+moveSummary(move)+'</button>').join('')+'</div>',
      foot: button('skip','No aprender') + (choice < 0 ? 'Elige qué ataque olvidar' : button('learn','Olvidar '+moves[choice].name)),
    }), (id,close,refresh) => {
      if (id==='skip' || id==='learn') {
        close();
        resolve(id==='skip' ? null : choice);
      } else {
        choice=Number(id);
        refresh();
        document.querySelector<HTMLButtonElement>('dialog .learn [aria-pressed="true"]')?.focus();
      }
    });
  });
}

/** Pregunta, escena y carta. Devuelve si ha evolucionado. `note` dice qué pasa con la carta. */
export function evolutionPanel(scene:Phaser.Scene,copy:Copy,level:number,note:string,moves?:MoveData[]):Promise<boolean> {
  const next=evolvedCopy(copy,level);
  const [before,after]=[species(copy.id),species(next.id)];
  const color='#'+TYPES[after.type].color.toString(16).padStart(6,'0');
  let step:'ask'|'play'|'card'='ask';
  const skip=new AbortController();
  return new Promise(resolve=>panel(scene,()=>step==='ask'?{title:'¡'+before.name+' puede evolucionar!',style:'evolving',
      body:'<div class="pair-forms"><img alt="" src="assets/criaturas/'+before.id+'.png"></div>',
      foot:button('later','Ahora no')+button('evolve','Evolucionar')}:
    step==='play'?{title:'',style:'evolving',body:evolutionStage(before.id,after.id,color),foot:'Toca para saltar'}:
    {title:'¡'+before.name+' es ahora '+after.name+'!',style:'evolving',
      body:flipper(face(byId.get(after.id)!,next,moves,rankFor(profile(),after.id)))+'<div class="result"><h3>'+after.name+'</h3><p>'+note+'</p></div>',
      foot:button('flip','Girar')+button('done','Continuar')},
  (id,close,refresh)=>{
    if(id==='flip') { flip(document.querySelector('.adventure')!); return; }
    if(id==='skip') { skip.abort(); return; }
    if(id==='evolve') {
      step='play';
      refresh();
      void playEvolution(document.querySelector<HTMLElement>('.adventure .evolution')!,skip.signal).then(()=>{
        step='card';
        refresh();
        document.querySelector<HTMLButtonElement>('.adventure [data-go=done]')?.focus({preventScroll:true});
      });
      return;
    }
    close();
    resolve(id==='done');
  }));
}

/** Enseña, una a una, las especies que han subido de rango. */
export function rankPanel(scene:Phaser.Scene,after:()=>void) {
  const p=profile();
  const up=p.rose?.[0];
  if(!up) return after();
  const id=up.id;
  const rank=rankFor(p,id);
  const copy=p.album.copies[id]?.[0] ?? p.run?.pending.find(c=>c.id===id) ?? p.run?.team.find(m=>m.fighter.data.id===id)?.copy;
  const member=p.run?.team.find(m=>m.fighter.data.id===id);
  const shown=copy && {...copy,id,level:member?.fighter.level??copy.level??startLevel};
  const gained=abilityIds(id).slice(rankIndex(up.from as Rank),rankIndex(rank)).flatMap((key,i)=>key?[{rank:ABILITY_RANKS[rankIndex(up.from)+i],...ABILITIES[key]}]:[]);
  panel(scene,()=>({title:'¡'+species(id).name+' sube a rango '+rank+'!',style:'evolving',
    body:flipper(face(byId.get(id)!,shown,undefined,rank))+'<div class="result"><p>Todas sus estadísticas han mejorado.</p>'+
      gained.map(a=>'<h3>'+a.name+'</h3><p>'+a.description+'</p>').join('')+'</div>',
    foot:button('flip','Girar')+button('done','Continuar')}),
  (action,close)=>{
    if(action==='flip') { flip(document.querySelector('.adventure')!); return; }
    p.rose!.shift();
    if(!p.rose!.length) p.rose=undefined;
    save();
    close();
    rankPanel(scene,after);
  },'done');
  document.querySelector<HTMLButtonElement>('.adventure [data-go=done]')?.focus({preventScroll:true});
}

export function pausePanel(scene:Phaser.Scene,done:(maps:boolean)=>void,start='main',chosen?:number) {
  const r=profile().run!;
  const entries=[
    ['team','Equipo','M6 17Q1 17 2 12L1 7 5 9 7 8M18 17Q23 17 22 12L23 7 19 9 17 8 M8 12C3 1 9 1 11 10L13 10C15 1 21 1 16 12C22 23 2 23 8 12Z M10 15v1M14 15v1 M4.5 12.5v.5M19.5 12.5v.5'],
    ['album','Álbum','M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'],
    ['bag','Mochila','M5 10a7 7 0 0 1 14 0v9q0 2-2 2H7q-2 0-2-2z M8 21v-7h8v7 M10 8h4'],
    ['options','Opciones','M3 7h6m4 0h8M3 17h10m4 0h4 M9 5h4v4H9z M13 15h4v4h-4z'],
  ];
  let page=start;
  let picked=chosen; // criatura con el menú abierto
  let moving=false;
  const focusTeam=(index:number)=>{
    if(picked!==undefined && !moving) placeMenu(picked);
    document.querySelector<HTMLButtonElement>(picked!==undefined && !moving?'dialog.adventure .member-pop button':'dialog.adventure .portrait-card[data-go="'+index+'"]:enabled')?.focus({preventScroll:true});
  };
  panel(scene,():View=>{
    const foot=button('back',page==='main'?'Continuar':'Volver');
    if(page==='main') return {title:'Pausa',foot,hint:profile().tokens.toLocaleString('es-ES')+' tokens',style:'pause',
      body:'<div class="shortcuts">'+entries.map(([key,label,path])=>button(key,
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label)).join('')+'</div>'};
    if(page==='options') return {title:'Opciones',foot,body:'<div class="summary"><h3>Controles</h3><p>Flechas o WASD para moverte · Mantén Z para correr</p><p>C para actuar · X para abrir el menú o volver</p>'+
      button('maps','Ir a mapas')+' '+button('restart','Reiniciar vuelta')+' '+button('new','Partida nueva')+' '+button('copy','Copia de seguridad')+'</div>'};
    if(page==='bag') return {title:'Mochila',foot,style:'pause',body:'<div class="shortcuts">'+
      button('pocion','Poción ×'+r.items.pocion+'<small>Recupera el 50 % de los PS</small>',!r.items.pocion)+
      button('revivir','Revivir ×'+r.items.revivir+'<small>Revive con el 50 % de los PS</small>',!r.items.revivir)+
      button('cura','Cura de estados ×'+r.items.cura+'<small>Quita quemado, envenenado, paralizado o dormido</small>',!r.items.cura)+'</div>'};
    if(page==='card') {
      const {copy,fighter:f}=r.team[picked!];
      return {title:f.data.name,style:'kept',body:flipper(face(byId.get(f.data.id)!,{...copy,id:f.data.id,level:f.level},f.moves,f.rank))+rankInfo(f.data.id,profile().ranks[f.data.id]??0),foot:foot+button('flip','Girar')};
    }
    if(page==='team' && moving) return {title:'Mover a '+r.team[picked!].fighter.data.name,body:portraitsPanel(r,picked),
      foot:button('back','Cancelar')+'Elige con quién cambia de sitio. La primera es la líder'};
    if(page==='team') return {title:'Equipo',body:portraitsPanel(r,undefined,picked)+(picked===undefined?'':memberMenu(r)),
      foot:'Toca una criatura '+button('main','Volver'),hint:r.pending.length+' sin asegurar'};
    return {title:page==='pocion'?'Elige a quién curar':page==='cura'?'Elige a quién quitar el estado':'Elige a quién revivir',
      body:members(r,page),foot,hint:r.pending.length+' sin asegurar'};
  },(id,close,refresh)=>{
    if(id==='album') return showCollection(refresh);
    if(id==='flip') { flip(document.querySelector('.adventure')!); return; }
    if(page==='card') {
      page='team';
      refresh();
      focusTeam(picked!);
      return;
    }
    if(page==='team' && id!=='main' && (id!=='back' || picked!==undefined)) {
      const last=picked??Number(id);
      if(id==='moves') {
        close();
        teachPanel(scene,r,last,()=>pausePanel(scene,done,'team',last));
        return;
      }
      if(id==='card') { page='card'; refresh(); return; }
      if(id==='move') moving=true;
      else if(moving) {
        if(id!=='back') {
          if(!swapPlaces(r,last,Number(id))) return;
          save();
          picked=undefined;
        }
        moving=false;
      } else picked=/^\d+$/.test(id) && Number(id)!==picked?Number(id):undefined;
      refresh();
      focusTeam(picked??last);
      return;
    }
    if(id==='main') picked=undefined;
    if(id==='maps'||(id==='back'&&page==='main')) {close();done(id==='maps');return;}
    if(id==='restart'||id==='new'||id==='copy') {
      close();
      (id==='new'?newGamePanel:id==='copy'?backupPanel:restartPanel)(scene,()=>pausePanel(scene,done));
      return;
    }
    if(id==='back') page=['pocion','revivir','cura'].includes(page)?'bag':'main';
    else if(/^\d+$/.test(id)) {
      if(page==='pocion'||page==='revivir'||page==='cura') {
        if(useItem(r,page,Number(id))) page='bag';
      }
      save();
    } else page=id;
    refresh();
  },'back');
  if(picked!==undefined) focusTeam(picked);
}

/** Cambio de criatura durante un combate. */
export function teamPanel(scene:Phaser.Scene,done:()=>void,swap:(index:number)=>void) {
  const r=profile().run!;
  panel(scene,()=>({title:'Cambiar cuesta un turno',body:members(r,'team'),foot:button('back','Volver')+'Elige un relevo'}),
  (id,close)=>{
    close();
    if(id==='back') done();
    else swap(Number(id));
  },'back');
}

export function packPanel(scene:Phaser.Scene,done:()=>void) {
  const r=profile().run!;
  const pack=r.pack!;
  let opened=false;
  panel(scene,()=>({
    title:opened?(pack.size===2?'Elige una carta':'Tu nueva carta'):pack.key.includes('mercader')?'Sobre comprado':pack.key.endsWith('/premio')?'Sobre raro':'Sobre encontrado',
    style:opened?'reveal':'packs',
    body:opened?pack.offers.map((copy,i)=>'<button data-go="'+i+'" class="choice">'+face(byId.get(copy.id)!,copy,undefined,rankFor(profile(),copy.id))+
      '<small>'+stats(copy)+'</small><b>'+(canJoin(r,copy)?'Añadir al equipo':'Llevar a la hoguera')+'</b></button>').join(''):
      wrapper(pack.size).replace('data-open','data-go'),
    foot:opened?'Asegura tu carta en una hoguera o al completar el mapa. '+button('flip','Girar'):'Toca el sobre para abrirlo',
  }),(id,close,refresh)=>{
    if(!opened){
      const foil=document.querySelector<HTMLButtonElement>('.adventure .foil');
      if(!foil || foil.disabled) return;
      foil.disabled=true;
      foil.classList.add('torn');
      setTimeout(()=>{if(foil.isConnected){opened=true;refresh();playOpening(document.querySelector<HTMLElement>('.adventure')!);}},650);
      return;
    }
    if(id==='flip'){ flip(document.querySelector('.adventure')!); return; }
    chooseCard(profile(),Number(id));
    save();
    close();
    done();
  });
}

function credits(scene:Phaser.Scene) {
  panel(scene,()=>({
    title:'Créditos',body:'<div class="summary"><h3>Feraria</h3><p>Diseño de juego · Felipe</p><p>Criaturas, cartas y dibujos de combate · Criadero de Feraria</p><p>Escenarios y viajero · Sendero, Campo, Granja y Trigal del molino</p><p>Iconos y efectos · Colección de recursos de Feraria</p><p>Phaser · Tiled · Poppins</p></div>',
    foot:button('back','Volver'),
  }),(_,close)=>{ close(); ending(scene); },'back');
}

export function resolveCopies(scene:Phaser.Scene,done:()=>void):boolean {
  const p=profile();
  const copies=excess(p);
  if(!copies) return false;
  const id=copies[0].id;
  let picked=-1;
  panel(scene,()=>{
    const worth=picked<0?0:transformValue(p,id,picked);
    const money=picked<0?0:sellValue(p,id,picked);
    return {title:species(id).name+' · Solo caben '+maxCopies+' copias',style:'spare',
      body:'<div class="sale">'+copies.map((c,i)=>button(String(i),'Nv. '+(c.level??5)+' · '+stats(c)).replace('<button','<button aria-pressed="'+(i===picked)+'"')).join('')+'</div>'+
        (picked<0?'':valuable(copies[picked],copies)),
      foot:picked<0?'Elige la copia que sobra':button('sell',money?'Vender · '+money+' tokens':'Está en tu equipo',!money)+
        (worth?button('transform','Transformar · +'+worth.toLocaleString('es-ES')+' puntos de rango'):'')};
  },(action,close,refresh)=>{
    if(action!=='sell' && action!=='transform') {
      picked=Number(action);
      refresh();
      document.querySelector<HTMLButtonElement>('dialog .sale [aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if(!(action==='sell'?sell:transform)(p,id,picked)) return;
    save();
    close();
    rankPanel(scene,()=>{ if(!resolveCopies(scene,done)) done(); });
  });
  return true;
}

export function ending(scene:Phaser.Scene) {
  const p=profile();
  if(p.evolving?.length) {
    void evolutionPanel(scene,p.evolving[0],levelAt(Infinity),'Carta nueva en tu álbum. Conservas también la de '+species(p.evolving[0].id).name+'.').then(accept=>{
      evolveCard(p,accept);
      save();
      ending(scene);
    });
    return;
  }
  if(resolveCopies(scene,()=>ending(scene))) return;
  const won=p.ending==='win';
  const first=p.wins===1;
  panel(scene,()=>({
    title:won?'¡Los trigales, completado!':'Tu equipo se ha debilitado',
    body:(won && first?'<div class="freed">'+picture('creddie')+'</div>':'')+
      '<div class="summary"><h3>'+(won?(first?'Has liberado a Creddie':'Has vencido al entrenador de Fera'):'De vuelta al Sendero')+'</h3><p>'+
      (won?(first?'Ya no está bajo la sombra de la Estirpe. Desde ahora su carta puede salir en los sobres de Los trigales, y un entrenador de Fera te espera al final del mapa.':'Puedes volver a retarle si completas otra vez el mapa.'):'Cartas sin asegurar perdidas · '+p.lost)+
      '</p><p>Cartas aseguradas esta vuelta · '+p.secured+'</p><p>Tokens · '+p.tokens.toLocaleString('es-ES')+'</p></div>',
    foot:button('menu','Mapas')+button('credits','Créditos')+button('album','Mi álbum')+button('again','Nueva vuelta'),
  }),(id,close,refresh)=>{
    if(id==='album') return showCollection(refresh);
    if(id==='credits'){close();credits(scene);return;}
    p.ending=undefined;
    save();
    close();
    if(id==='again') prepare(scene);
  });
}
