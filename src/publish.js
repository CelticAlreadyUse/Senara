import { cp, mkdir } from 'node:fs/promises';

const host=process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (host && !process.env.SENARA_SITE_URL) process.env.SENARA_SITE_URL='https://'+host;
await import('./build.js');
await mkdir('dist/src',{recursive:true});
const files=['index.html','en','ar','id','style.css','main.js','assets','vendor',
  'src/content.js','src/studio.js','src/software.js','src/surfaces.js','src/villa.js'];
if (process.env.SENARA_SITE_URL) files.push('sitemap.xml','robots.txt');
for (const file of files) await cp(file,'dist/'+file,{recursive:true});
