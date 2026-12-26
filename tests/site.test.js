import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { locales } from '../src/content.js';
import { GLTFLoader } from '../vendor/three.js';

function build(t,options={}) {
  const cwd=mkdtempSync(join(tmpdir(),'senara-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  execFileSync(process.execPath,[resolve('src/build.js')],{
    cwd,stdio:'inherit',env:{...process.env,SENARA_SITE_URL:'',SENARA_EMAIL:'',SENARA_WHATSAPP:'',...options}
  });
  return path=>readFileSync(join(cwd,path),'utf8');
}

test('Every locale has reachable pages, linked sections and image assets',t=>{
  const read=build(t);
  for (const lang of ['en','id','ar']) {
    assert.deepEqual(Object.keys(locales[lang]).sort(),Object.keys(locales.en).sort());
    for (const slug of ['','contact/','studio/','projects/villa-aruna/','projects/canopy-house/','projects/sela-residence/']) {
      const path='/'+lang+'/'+slug;
      const html=read(path+'index.html');
      assert.ok(html.includes('dir="'+(lang==='ar'?'rtl':'ltr')+'"'));
      assert.doesNotMatch(html,/undefined|\[object Object\]/);
      assert.match(html,/data-email="" data-whatsapp=""/);
      assert.equal((html.match(/<canvas /g)||[]).length,slug ? 0 : 1);
      for (const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const link=new URL(href,'https://senara.example'+path);
        if (!link.pathname.endsWith('/')) {
          assert.ok(existsSync('.'+link.pathname),href);
          continue;
        }
        const target=read(link.pathname+'index.html');
        if (link.hash) assert.ok(target.includes('id="'+link.hash.slice(1)+'"'),path+' -> '+href);
      }
    }
  }
});

test('Configured builds generate absolute metadata and include all 18 routes',t=>{
  const site='https://senara.example';
  const read=build(t,{SENARA_SITE_URL:site,SENARA_EMAIL:'hello@senara.example',SENARA_WHATSAPP:'12025550123'});
  const pages=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.equal(new Set(pages).size,18);
  assert.ok(read('robots.txt').includes(site+'/sitemap.xml'));
  for (const page of pages) {
    const html=read(new URL(page).pathname+'index.html');
    assert.ok(html.includes('rel="canonical" href="'+page+'"'));
    const schema=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url,page);
    assert.match(html,/data-email="hello@senara.example" data-whatsapp="12025550123"/);
  }
});

test('The model includes indexed geometry for all stages and surface controls',async()=>{
  const file=readFileSync('assets/aruna.glb');
  const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  const stages=new Set(),materials=new Set();
  scene.traverse(mesh=>{
    if (!mesh.isMesh) return;
    assert.ok(mesh.geometry.index && mesh.geometry.attributes.normal);
    stages.add(Number(mesh.name[1]));
    materials.add(mesh.material.name);
  });
  assert.deepEqual(stages,new Set([0,1,2,3,4]));
  for (const name of ['Stone','Floor','Timber','Glass','Light','Pool']) assert.ok(materials.has(name),name);
});
