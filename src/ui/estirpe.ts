import type Phaser from 'phaser';

// Se conserva el original. Cada fotograma se convierte una vez y se reutiliza.
export function shadowFrame(scene:Phaser.Scene, source:string) {
  const key='estirpe-'+source;
  if(scene.textures.exists(key)) return key;
  const texture=scene.textures.get(source);
  const f=texture.get();
  const image=texture.getSourceImage();
  const c=document.createElement('canvas');
  c.width=image.width;
  c.height=f.cutHeight;
  const ctx=c.getContext('2d')!;
  ctx.drawImage(image as CanvasImageSource,0,0);
  const pixels=ctx.getImageData(0,0,c.width,c.height);
  const data=pixels.data;
  const stride=c.width*4;
  for(let i=0;i<data.length;i+=4) {
    if(!data[i+3]) continue;
    const edge=[-4,4,-stride,stride].some(d=>!data[i+d+3]);
    const light=(data[i]+2*data[i+1]+data[i+2])/4;
    // Sin marcas de ojos del Criadero, solo se iluminan los bordes.
    const v=edge ? 230 : light>150 ? 52 : light>85 ? 24 : 0;
    data[i]=v;
    data[i+1]=Math.round(v*1.044);
    data[i+2]=Math.round(v*1.11);
  }
  ctx.putImageData(pixels,0,0);
  scene.textures.addCanvas(key,c);
  const shadow=scene.textures.get(key);
  shadow.setFilter(1);
  // Misma numeración que la tira original para que nunca aparezca un cuadro en color.
  if(c.width>f.cutWidth) {
    for(let i=0;i<c.width/f.cutWidth;i++) shadow.add(String(i),0,i*f.cutWidth,0,f.cutWidth,c.height);
  }
  return key;
}
