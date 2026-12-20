import teams from '../../src/data/encuentros.json' with {type:'json'};

// Los identificadores antiguos se mantienen para las partidas guardadas.
export const shadows=[...new Set(Object.entries(teams).filter(([,ids])=>ids.length===1).map(([,ids])=>ids[0]))];
if(shadows.length>8) throw Error('No caben todas las siluetas en el atlas');
export function shadowIndex(zone,name) {
  const i=shadows.indexOf(teams[zone+'/'+name]?.[0]);
  if(i<0) throw Error('Encuentro sin silueta '+zone+'/'+name);
  return 216+i;
}
