import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../vendor/three.js';

// Tileable height fields in linear space. The same data drives relief,
// micro-roughness and the diffuse grain so their details stay aligned.
export function surfaceTextures() {
  let seed=17;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const tile=Float32Array.from({length:128*128},random);
  const at=(x,y)=>tile[(y&127)*128+(x&127)];
  function noise(u,v) {
    const x=Math.floor(u),y=Math.floor(v);
    const a=u-x,b=v-y;
    const s=a*a*(3-2*a),t=b*b*(3-2*b);
    return ((1-s)*at(x,y)+s*at(x+1,y))*(1-t)+((1-s)*at(x,y+1)+s*at(x+1,y+1))*t;
  }
  function texture(kind) {
    const size=256;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    const pixels=ctx.createImageData(size,size);
    for (let j=0;j<size;j++) {
      for (let i=0;i<size;i++) {
        const x=i/size,y=j/size;
        const fine=noise(128*x,128*y);
        const vein=noise(4*x,8*y)*.11+noise(16*x,16*y)*.018;
        const pore=noise(32*x,64*y);
        let tone=222+fine*28+16*(pore-.5);
        if (kind==='wood') {
          const rings=2*Math.PI*(26*y+vein*7);
          tone+=11*Math.sin(rings)+8*Math.cos(3*rings)+29*(noise(8*x,128*(y+vein))-.5);
        } else if (kind==='stone') {
          tone+=24*(noise(4*x,8*y)-.5)-Math.pow(pore,8)*68+8*Math.sin((y+vein)*Math.PI*10);
        } else {
          tone+=7*Math.sin(32*Math.PI*x)*Math.sin(32*Math.PI*y);
        }
        pixels.data.set([tone,tone,tone,255],(j*size+i)*4);
      }
    }
    ctx.putImageData(pixels,0,0);
    const map=new CanvasTexture(canvas);
    map.wrapS=map.wrapT=RepeatWrapping;
    map.anisotropy=4;
    return map;
  }
  return {wood:texture('wood'),stone:texture('stone'),fabric:texture('fabric')};
}

// A small panoramic light probe, with a bright sky, a band of foliage
// and a warm ground plane reflected in the glass and brushed bronze.
export function surroundings() {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  ['#87acc7','#fff2d1','#a99978','#716854'].forEach((c,i)=>gradient.addColorStop([0,.48,.57,1][i],c));
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,512,256);
  for (let i=0;i<512;i++) {
    const top=112+7*Math.sin(i*.17)+6*Math.sin(i*.32)+4*Math.sin(i*4);
    ctx.fillStyle=i%3 ? '#364126' : '#566345';
    ctx.fillRect(i,top,1,144-top);
  }
  const env=new CanvasTexture(canvas);
  env.mapping=303; // Three.js EquirectangularReflectionMapping
  env.colorSpace=SRGBColorSpace;
  return env;
}
