// A depth-buffered, flat-shaded path for browsers that cannot obtain WebGL 2.
// Only the Villa Aruna GLB is supported (indexed meshes, world-space vertices).
import { Color, Vector3 } from '../vendor/three.js';

export function softwareView(canvas, meshes, sunlight, sky) {
  const context=canvas.getContext('2d',{alpha:false});
  if (!context) throw new Error('Canvas unavailable');
  const maxVertices=Math.max(...meshes.map(mesh=>mesh.geometry.attributes.position.count));
  const scratch=maxVertices*3;
  const projected=new Float32Array(scratch+12);
  const viewSpace=new Float32Array(scratch);
  const direction=new Vector3();
  const color=new Color();
  let pixels, depth, frame;
  let width=0, height=0;
  // Cache a sunlight depth map across camera motions. Project along the sun
  // direction onto the ground so only the sun and assembly can invalidate it.
  const side=768, scale=side/24;
  const shadows=new Float32Array(side*side);
  let lastSun='';
  function sunMap() {
    const key=direction.toArray().join(',')+meshes.map(m=>m.visible ? m.position.y : '-').join(',');
    if (key===lastSun) return;
    lastSun=key;
    const previous={depth,pixels,width,height};
    depth=shadows;
    depth.fill(0);
    width=height=side;
    pixels=null;
    for (const mesh of meshes) {
      if (!mesh.visible || !mesh.castShadow) continue;
      const {position:p}=mesh.geometry.attributes;
      const f=mesh.geometry.index.array;
      for (let i=0;i<p.count;i++) {
        const y=p.getY(i)+mesh.position.y;
        projected[3*i]=side/2+(p.getX(i)-direction.x*y/direction.y)*scale;
        projected[3*i+1]=side/2+(p.getZ(i)-direction.z*y/direction.y)*scale;
        projected[3*i+2]=y+1;
      }
      for (let i=0;i<f.length;i+=3) triangle(f[i]*3,f[i+1]*3,f[i+2]*3,0);
    }
    ({depth,pixels,width,height}=previous);
  }

  function resize(moving=false) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const limit=moving ? 420000 : 1300000;
    const ratio=Math.min(1.6,devicePixelRatio,Math.sqrt(limit/(w*h)));
    if (width===Math.round(w*ratio) && height===Math.round(h*ratio)) return;
    width=canvas.width=Math.max(1,Math.round(w*ratio));
    height=canvas.height=Math.max(1,Math.round(h*ratio));
    frame=context.createImageData(width,height);
    pixels=new Uint32Array(frame.data.buffer);
    depth=new Float32Array(width*height);
  }
  function packed(r,g,b) {
    return 0xff000000 | Math.min(255,b)<<16 | Math.min(255,g)<<8 | Math.min(255,r);
  }
  function triangle(a,b,c,shade) {
    const ax=projected[a], ay=projected[a+1], az=projected[a+2];
    const bx=projected[b], by=projected[b+1], bz=projected[b+2];
    const cx=projected[c], cy=projected[c+1], cz=projected[c+2];
    if (az<=0 || bz<=0 || cz<=0) return;
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if (Math.abs(area)<.03) return;
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));
    const right=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)));
    const bottom=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
    const du=(cy-ay)/area, dv=(ay-by)/area;
    for (let y=top;y<=bottom;y++) {
      let u=du*(left-ax)-(cx-ax)*(y-ay)/area;
      let v=dv*(left-ax)+(bx-ax)*(y-ay)/area;
      for (let x=left;x<=right;x++,u+=du,v+=dv) {
        if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
        const z=az+u*(bz-az)+v*(cz-az);
        const i=y*width+x;
        if (z>depth[i]) {
          depth[i]=z;
          if (pixels) pixels[i]=shade;
        }
      }
    }
  }
  // Clip faces that cross the eye plane instead of dropping a whole wall
  // or the pool as soon as one of its corners moves behind the camera.
  function clippedTriangle(a,b,c,shade,near,focal) {
    if (!projected[a+2] && !projected[b+2] && !projected[c+2]) return;
    let end=scratch,prev=c;
    for (const point of [a,b,c]) {
      const z=viewSpace[point+2],prevZ=viewSpace[prev+2];
      if ((z>near)!==(prevZ>near)) {
        const t=(near-prevZ)/(z-prevZ);
        const x=viewSpace[prev]+t*(viewSpace[point]-viewSpace[prev]);
        const y=viewSpace[prev+1]+t*(viewSpace[point+1]-viewSpace[prev+1]);
        projected[end++]=width*.5+x*focal/near;
        projected[end++]=height*.5-y*focal/near;
        projected[end++]=1/near;
      }
      if (z>near) {
        projected[end++]=projected[point];
        projected[end++]=projected[point+1];
        projected[end++]=projected[point+2];
      }
      prev=point;
    }
    triangle(scratch,scratch+3,scratch+6,shade);
    if (end===scratch+12) triangle(scratch,scratch+6,scratch+9,shade);
  }
  // Recover world positions from inverse depth. This gives the lightweight
  // renderer a soft canopy shadow and warm lamps without a second geometry pass.
  function shadePavilion(camera,focal) {
    const m=camera.matrixWorld.elements;
    const lift=meshes.find(mesh=>mesh.name==='S3_Roof');
    const shelter=lift?.visible && lift.position.y===0;
    const platform=meshes.some(mesh=>mesh.userData.stage===1 && mesh.visible);
    const dx=direction.x/direction.y, dz=direction.z/direction.y;
    const lampPower=Math.max(.05,1-sky.intensity*.55);
    for (let j=0; j<height; j++) {
      const v=(height*.5-j)/focal;
      for (let i=0; i<width; i++) {
        const index=j*width+i;
        const u=(i-width*.5)/focal;
        if (!depth[index]) {
          // Contact shadow on the studio floor below the plinth.
          const rayY=m[1]*u+m[5]*v-m[9];
          if (rayY>=0) continue;
          const d=(-.91-m[13])/rayY;
          const x=Math.abs(m[12]+(m[0]*u+m[4]*v-m[8])*d);
          const z=Math.abs(m[14]+(m[2]*u+m[6]*v-m[10])*d);
          const gap=Math.max(x-9,z-6.25,0);
          if (gap>2.2) continue;
          const gain=1-.42/(1+gap*gap*12);
          const c=pixels[index];
          pixels[index]=packed((c&255)*gain,((c>>8)&255)*gain,((c>>16)&255)*gain);
          continue;
        }
        const y=m[13]+(m[1]*u+m[5]*v-m[9])/depth[index];
        if (y>4.4 || y<-.01) continue;
        const x=m[12]+(m[0]*u+m[4]*v-m[8])/depth[index];
        const z=m[14]+(m[2]*u+m[6]*v-m[10])/depth[index];
        // Intersect a rippled reflected ray with the pavilion roof and facade.
        if (Math.abs(y-.056)<.002 && Math.abs(x+1.9)<5.84 && Math.abs(z-3.3)<2.4) {
          const wave=Math.sin(z*93+Math.sin(x*4.7))* .045+Math.sin(z*36+x*2)*.025;
          const slope=(m[13]-y)/(m[14]-z);
          const roofZ=z-(3.65-y)/slope;
          const roofX=x+(x-m[12])*(3.65-y)/(m[13]-y);
          const reflection=shelter && Math.abs(roofX+.32)<7.9 && Math.abs(roofZ+1.86+wave*8)<3.44;
          const edge=platform && z*slope>0 && z*slope<.58+wave;
          const shine=reflection ? .34 : edge ? .72 : 1;
          const c=pixels[index];
          const streak=Math.max(0,1-Math.abs(Math.sin((x+wave*4)*1.1)) * 2.3);
          const ripple=wave+.045*Math.sin(x*34-z*117);
          const shimmer=lampPower*streak*Math.max(0,.4+ripple*5)*110;
          const sparkle=(.32+ripple)*sky.intensity*shine;
          pixels[index]=packed((c&255)*.83+sparkle*127+shimmer,((c>>8)&255)*.79+sparkle*142+shimmer*.65,((c>>16)&255)*.82+sparkle*155+shimmer*.33);
          continue;
        }
        const u0=Math.round((x-y*dx)*scale+side/2);
        const v0=Math.round((z-y*dz)*scale+side/2);
        const offset=v0*side+u0;
        const h=y+1.055;
        let shadow=0;
        if (u0>0 && u0<side-1 && v0>0 && v0<side-1) {
          shadow=((shadows[offset]>h)*2+(shadows[offset-1]>h)+(shadows[offset+1]>h)
            +(shadows[offset+side]>h)+(shadows[offset-side]>h))/6;
        }
        const lampX=Math.min(Math.abs(x+3.54),Math.abs(x-2.13),Math.abs(x-5.16));
        const room=shelter && y<3.66 ? 185/(.76+lampX*lampX+(y-2.1)**2+(z+3.04)**2) : 0;
        const stair=platform && y<1 ? 92/(1+(x-5.62)**2+5*(z-1.58)**2) : 0;
        const path=y<.7 && z>2.35 && x>4 && x<7.8 ?
          52/(1+7*(Math.min(x-4.24,7.63-x)**2+((z+.15)%1.6-.8)**2)) : 0;
        const intensity=lampPower*(room+stair+path);
        const c=pixels[index];
        const grain=Math.abs(y-.582)<.002 ? .07*Math.sin(x*154+Math.sin(z*6+x)) : 0;
        const gain=1-shadow*Math.min(.38,sunlight.intensity*.13)+grain;
        pixels[index]=packed((c&255)*gain+intensity,((c>>8)&255)*gain+intensity*.64,
          ((c>>16)&255)*gain+intensity*.29);
      }
    }
  }
  function render(scene,camera) {
    if (!pixels) return;
    depth.fill(0);
    color.copy(scene.background).convertLinearToSRGB();
    pixels.fill(packed(color.r*255,color.g*255,color.b*255));
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const m=camera.matrixWorldInverse.elements;
    const focal=height*.5*camera.projectionMatrix.elements[5];
    direction.copy(sunlight.position).normalize();
    sunMap();
    for (const mesh of meshes) {
      const material=mesh.material;
      if (!mesh.visible || material.name==='Glass') continue;
      const {position,normal}=mesh.geometry.attributes;
      const faces=mesh.geometry.index.array;
      for (let i=0; i<position.count;i++) {
        const x=position.getX(i),y=position.getY(i)+mesh.position.y,z=position.getZ(i);
        const distance=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
        const inv=distance>camera.near ? 1/distance : 0;
        viewSpace[3*i]=m[0]*x+m[4]*y+m[8]*z+m[12];
        viewSpace[3*i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
        viewSpace[3*i+2]=distance;
        projected[3*i]=width*.5+focal*viewSpace[3*i]*inv;
        projected[3*i+1]=height*.5-focal*viewSpace[3*i+1]*inv;
        projected[3*i+2]=inv;
      }
      color.copy(material.color).convertLinearToSRGB();
      const r=color.r*255, g=color.g*255, b=color.b*255;
      const lit=material.name==='Light';
      const ambient=.31+sky.intensity*.153;
      for (let k=0; k<faces.length;k+=3) {
        const a=faces[k],ny=normal.getY(a);
        const incidence=normal.getX(a)*direction.x+ny*direction.y+normal.getZ(a)*direction.z;
        const diffuse=Math.max(0,incidence)*sunlight.intensity*.21;
        const base=lit ? 1.45 : ambient*(.95+.24*ny);
        const shade=packed(r*(base+diffuse*sunlight.color.r),g*(base+diffuse*sunlight.color.g),b*(base+diffuse*sunlight.color.b));
        const v0=a*3,v1=faces[k+1]*3,v2=faces[k+2]*3;
        if (projected[v0+2] && projected[v1+2] && projected[v2+2]) triangle(v0,v1,v2,shade);
        else clippedTriangle(v0,v1,v2,shade,camera.near,focal);
      }
    }
    shadePavilion(camera,focal);
    context.putImageData(frame,0,0);
  }
  return {render,resize};
}
