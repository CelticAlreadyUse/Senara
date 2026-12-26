import { practice } from './studio.js';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { locales } from './content.js';

const languages = Object.keys(locales);
const slugs = ['villa-aruna', 'canopy-house', 'sela-residence'];
const images = ['aruna', 'canopy', 'sela'];
const site = process.env.SENARA_SITE_URL ? new URL(process.env.SENARA_SITE_URL).origin : '';
const routes = ['',...slugs,'studio','contact'];
const email=process.env.SENARA_EMAIL || '';
const whatsapp=process.env.SENARA_WHATSAPP || '';
if (email && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) throw Error('Invalid SENARA_EMAIL');
if (whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp)) throw Error('Invalid SENARA_WHATSAPP');
const demo=!email && !whatsapp;
const url = (lang, slug = '') => '/' + lang + '/' + (slug ? (slugs.includes(slug) ? 'projects/' : '') + slug + '/' : '');
const asset = (file) => '/assets/' + file;
const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const picture = (name, alt, options = 'loading="lazy"') => `<img src="${asset(name + '.webp')}" alt="${escape(alt)}" ${options}>`;
const button = (title, attrs = '', className = 'link') => `<button type="button" class="${className}" ${attrs}>${title}</button>`;
const ids = ['model','projects','studio','journal','contact'];
const arrow = '<span class="arrow" aria-hidden="true">↗</span>';

function page(lang, slug, content, cover) {
  const t = locales[lang];
  const index = slugs.indexOf(slug);
  const home = url(lang);
  const path = url(lang, slug);
  const title = !slug ? `SENARA — ${t.title}` : `${index<0 ? t[slug] : t.catalog[index][0]} — SENARA`;
  const description = !slug ? t.description : index>=0 ? t.catalog[index][3] : slug==='studio' ? t.philosophy : t.welcome;
  const schema={
    '@context':'https://schema.org',
    '@type':index>=0 ? 'CreativeWork' : slug==='contact' ? 'ContactPage' : slug==='studio' ? 'AboutPage' : 'WebSite',
    name:title,description,inLanguage:lang,url:site+path,image:site+asset(cover+'.webp'),
    publisher:{'@type':'Organization',name:'SENARA',url:site+home}
  };
  const structured=site ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>` : '';
  const canonical = site ? `<link rel="canonical" href="${site + path}">` : '';
  const alternates = languages.map(key => `<link rel="alternate" hreflang="${key}" href="${site + url(key, slug)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${site + url('en', slug)}">`;
  const nav = ids.map(id => `<a href="${routes.includes(id) ? url(lang,id) : home+'#'+id}" ${id===slug ? 'aria-current="page"' : ''}>${id === 'model' ? t.tour : t[id]}</a>`).join('');
  const languageNav = languages.map(key => `<a href="${url(key, slug)}" lang="${key}" hreflang="${key}" aria-label="${key === 'ar' ? 'ع' : key.toUpperCase()} · ${locales[key].language}" ${lang === key ? 'aria-current="page"' : ''}>${key === 'ar' ? 'ع' : key.toUpperCase()}</a>`).join('');
  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:site_name" content="SENARA">
<meta property="og:type" content="${index<0?'website':'article'}">
${site ? `<meta property="og:url" content="${site+path}">` : ''}
<meta name="theme-color" content="#1b241f">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/mark.svg">
<link rel="preload" as="font" type="font/ttf" crossorigin href="/assets/${lang==='ar'?'arabic-display':'serif'}.ttf">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${site + asset(cover + '.webp')}">
${canonical}${alternates}${structured}
<link rel="stylesheet" href="/style.css">
<script type="module" src="/main.js"></script>
</head>
<body data-page="${slug||'home'}" data-email="${escape(email)}" data-whatsapp="${whatsapp}">
<a class="skip" href="#main">${t.skip}</a>
<header class="site-header">
  <a class="logo" lang="en" dir="ltr" href="${home}">SENARA</a>
  <nav id="nav" aria-label="${t.menu}">${nav}${button(t.start, 'data-brief', 'nav-brief')}</nav>
  <div class="header-actions">
    <div class="languages" role="group" aria-label="${t.languageLabel}">${languageNav}</div>
    ${button(t.start, 'data-brief', 'link header-brief')}
    <button id="menu" type="button" aria-label="${t.menu}" aria-expanded="false" aria-controls="nav"><span></span><span></span></button>
  </div>
</header>
${content}
<footer><a class="logo" href="${home}">SENARA</a><span>${t.signature}</span><a class="link" href="${url(lang,'contact')}">${t.contact}</a>${button(t.start + arrow, 'data-brief')}</footer>
<dialog id="modal" class="brief" aria-labelledby="brief-title"><button type="button" id="close" aria-label="${t.close}">×</button><div id="content"></div></dialog>
</body></html>
`;
}

function home(lang) {
  const t = locales[lang];
  const card = ([name, place, kind, , alt], i) => `<a href="${url(lang, slugs[i])}">
    <div class="crop">${picture(images[i], alt)}</div>
    <span>${name} ${arrow}</span><small>${place} · ${kind}</small>
  </a>`;
  return page(lang, '', `
<main id="main">
  <section class="hero" aria-labelledby="hero-title">
    <div class="scenes">
      ${t.catalog.map((project, i) => picture(images[i], project[4], i === 0 ? 'class="active" fetchpriority="high"' : 'loading="lazy" fetchpriority="low" aria-hidden="true"')).join('')}
    </div>
    <div class="intro">
      <div class="eyebrow">${t.eyebrow}</div>
      <h1 id="hero-title">${t.hero[0]}<br>${t.hero[1]}${lang === 'ar' ? '' : ' '}<i>${t.hero[2]}</i></h1>
      <a href="#model" class="explore"><span class="circle" aria-hidden="true">↓</span> ${t.tour}</a>
    </div>
    <div class="controls">
      <div class="steps">
        <button type="button" class="circle" id="prev" aria-label="${t.catalog[2][0]}"><span aria-hidden="true">←</span></button>
        <button type="button" class="circle" id="next" aria-label="${t.catalog[1][0]}"><span aria-hidden="true">→</span></button>
      </div>
      <a id="featured" href="#model" aria-live="polite"><span><b>${t.catalog[0][0]}</b><small>${t.catalog[0][1]}</small></span>${arrow}</a>
    </div>
  </section>
  ${viewer(t, lang)}
  <section id="projects" class="pad"><div class="project-heading"><h2>${t.selected[0]} <i>${t.selected[1]}</i></h2>
    <a class="link" href="${url(lang,slugs[0])}">${t.catalog[0][0]} ${arrow}</a></div>
    <div class="grid">${t.catalog.map((item,i) => i ? card(item,i) : "").join('')}</div>
  </section>
  <section class="pad" id="studio">${picture('room1', t.rooms[1])}
    <div><div class="eyebrow">${t.studio}</div><h2>${t.studioTitle[0]}<br>${t.studioTitle[1]} <i>${t.studioTitle[2]}</i></h2>
    <p>${t.philosophy}</p><p>${t.process}</p><a class="link" href="${url(lang,'studio')}">${t.about} ${arrow}</a></div>
  </section>
  <section id="journal" class="pad"><h2>${t.field[0]} <i>${t.field[1]}</i></h2>
    ${t.notes.map(([heading, body]) => `<details><summary>${heading}</summary><p>${body}</p></details>`).join('')}
  </section>
</main>`, 'aruna');
}

function viewer(t, lang) {
  const options = (items, selected=0) => items.map((item,i) =>
    `<option value="${i}" ${i === selected ? 'selected' : ''}>${item}</option>`).join('');
  const control = (key,label,icon) => button(`<span aria-hidden="true">${icon}</span>`,
    `data-view="${key}" aria-label="${label}" title="${label}"`, 'circle');
  return `<section id="model" aria-labelledby="model-title">
    <div class="viewport">
      ${picture('aruna-model', t.modelLabel, 'class="model-poster" loading="lazy"')}
      <canvas tabindex="0" aria-label="${t.modelLabel}" aria-describedby="guide" hidden></canvas>
    </div>
    <div class="model-top">
      <div><h2 id="model-title">${t.catalog[0][0]}</h2>
        <a class="link" href="${url(lang, slugs[0])}#rooms">${t.spaces} ${arrow}</a>
      </div>
      <div class="view-actions">
      <button type="button" id="tour" hidden aria-pressed="false"><span aria-hidden="true"></span><bdi>${t.tourStart}</bdi></button>
      <button type="button" class="circle" id="fullscreen" aria-label="${t.fullscreen}" title="${t.fullscreen}" aria-pressed="false">
        <span class="expand-icon" aria-hidden="true"></span>
      </button></div>
    </div>
    <p id="model-status" role="status"></p>
    <div class="camera-controls" hidden>
      ${control('zoomIn',t.zoomIn,'+')}${control('zoomOut',t.zoomOut,'−')}
      ${control('orbit',t.orbit,'↻')}${control('reset',t.reset,'⌂')}
    </div>
    <div class="model-bottom">
      <div class="model-controls" hidden>
        <p id="guide">${t.instructions}</p>
        <div class="dock">
          <label>${t.camera}<select id="camera">${options(t.views)}</select></label>
          <label>${t.light}<select id="light">${options(t.time,3)}</select></label>
          <button type="button" id="customize" aria-expanded="false" aria-controls="settings">${t.settings}<span aria-hidden="true">＋</span></button>
        </div>
      </div>
      <a class="next-projects" href="#projects">${t.projects} ↓</a>
    </div>
    <aside id="settings" aria-labelledby="settings-title" hidden>
      <div class="panel-head"><h3 id="settings-title">${t.settings}</h3>${button('×',`id="hide-settings" aria-label="${t.close}"`,'circle')}</div>
      <label>${t.stageLabel}<select id="stage">${options(t.stages,4)}</select></label>
      <p id="stage-note"></p>
      <div class="assembly">${['roof','layers','plan'].map(key=>button(t[key],`data-view="${key}" aria-pressed="false"`,'toggle')).join('')}</div>
      ${['finish','wood','floor'].map(key => `<fieldset><legend>${key === 'finish' ? t.material : t[key]}</legend>
        ${t[key === 'finish' ? 'finishes' : key+'s'].map((name,i)=>`<label><input type="radio" name="${key}" value="${i}" ${i===0?'checked':''}>
          <span class="swatch ${key}-${i}"></span>${name}</label>`).join('')}
      </fieldset>`).join('')}
      ${button(t.start+arrow,'data-brief data-aruna','dark')}
    </aside>
  </section>`;
}

function project(lang, slug, index) {
  const t = locales[lang];
  const [name, place, kind, story, alt] = t.catalog[index];
  const rooms = index === 0 ? `
  <section id="rooms" class="pad">
    <h2>${t.spaces}</h2>
    <div class="room-explorer">
      <div class="room-options">
      <div class="plan" dir="ltr">
        <svg viewBox="0 0 300 180" fill="none" stroke="currentColor" aria-hidden="true">
          <path stroke-width="3" d="M13 10H285V94H13Z M86 10V85 M200 10V72H229 M225 10V56"/>
          <path d="M13 94H285V111H13Z M235 118H285 M235 125H285 M235 132H285 M32 26h29v45H32zM102 23h82v14h-82zM124 52h36v16h-36z"/>
          <path fill="#aec0b855" d="M15 116h198v59H15z"/>
          <circle cx="249" cy="153" r="17"/><circle cx="273" cy="146" r="9"/>
        </svg>
        ${t.rooms.map((name, i) => `<button class="pin" type="button" data-room="${i}" aria-pressed="${i === 0}" aria-label="${i+1} · ${name}" style="left:${[48,65,82][i]}%;top:${[25,57,85][i]}%">${i + 1}</button>`).join('')}
      </div>
      ${t.rooms.map((name, i) => `<button type="button" data-room="${i}" aria-pressed="${i === 0}">${name}</button>`).join('')}
      <p id="caption" aria-live="polite">${t.roomText[0]}</p><a class="link" id="view-room" href="${url(lang)}?view=3#model">${t.tour} ${arrow}</a></div>
      ${picture('room0', t.rooms[0], 'id="room" loading="lazy"')}
    </div>
    <div class="compare" dir="ltr">${picture('aruna', t.dusk)}${picture('day', t.day)}<span aria-hidden="true"></span><input type="range" value="50" aria-label="${t.compare}"></div>
    <div class="compare-caption"><span>${t.day}</span><span>${t.dusk}</span></div>
  </section>` : '';
  return page(lang, slug, `
<main id="main" data-project="${index}">
  <section class="project-hero hero" aria-labelledby="project-title">
    <div class="scenes">${picture(images[index], alt, 'class="active" fetchpriority="high"')}</div>
    <div class="intro"><a class="link all-projects" href="${url(lang)}#projects">${t.back} ${arrow}</a>
      <div class="eyebrow">${place} · ${kind}</div><h1 id="project-title">${name}</h1>
      ${index === 0 ? `<a class="explore" href="${url(lang)}#model"><span class="circle" aria-hidden="true">↗</span> ${t.makingCta}</a>` : ''}
    </div>
  </section>
  <dl class="specs">${t.facts.map((label,i)=>{
    const n=practice.projects[index][i];
    const value=i===3 ? t.palette[index] : i===0 ? n : new Intl.NumberFormat(lang).format(n)+' '+t.unit;
    return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  }).join('')}</dl>
  <section class="pad project-story">
    <div><div class="eyebrow">${t.caseTitle}</div><h2>${t.approach[index][0]}</h2></div>
    <div><p>${story}</p><p>${t.approach[index][1]}</p></div>
  </section>
  ${rooms}
  <section class="pad project-cta">
    <h2>${t.invitations[index]}</h2>
    <div><p>${t.invitation}</p>${button(t.start + arrow, 'data-brief')}</div>
  </section>
</main>`, images[index]);
}

function studioPage(lang) {
  const t=locales[lang];
  return page(lang,'studio',`
<main id="main">
  <section class="atelier">
    <div><div class="eyebrow">${t.studio} · Ubud, Bali</div>
      <h1>${t.studioTitle[0]}<br>${t.studioTitle[1]} <i>${t.studioTitle[2]}</i></h1>
      <p>${t.philosophy}</p><a class="link" href="#process">${t.workflow} ↓</a>
    </div>
    ${picture('room0',t.rooms[0],'fetchpriority="high"')}
  </section>
  <section class="principal pad">
    <figure>${picture('maquette',t.studyAlt)}<figcaption>${t.study} · ${t.catalog[0][0]}</figcaption></figure>
    <div><div class="eyebrow">${t.role}</div>
      <h2 lang="en" dir="ltr">${practice.principal}</h2><p>${t.history}</p><p>${t.portrait}</p>
      <a href="${url(lang,'contact')}" class="link">${t.contactLink} ${arrow}</a>
    </div>
  </section>
  <section id="process" class="pad"><h2>${t.workflow}</h2>
    <ol>${t.phases.map(([title,body],i)=>`<li><span aria-hidden="true">0${i+1}</span><h3>${title}</h3><p>${body}</p></li>`).join('')}</ol>
    ${button(t.start+arrow,'data-brief','dark')}
  </section>
</main>`, 'room0');
}

function contactPage(lang) {
  const t=locales[lang];
  return page(lang,'contact',`
<main id="main">
  <section class="atelier visit">
    <div><div class="eyebrow">${t.meet}</div>
      <h1>${t.visit}</h1><p>${t.welcome}</p>
      ${button(t.start+arrow,'data-brief','dark')}
      <address>
        <div>${t.appointment}<br><bdi>${practice.address}</bdi><br><bdi>${practice.city}</bdi></div>
        <div>${t.hours}<br>
          ${email ? `<a href="mailto:${email}">${email}</a>` : demo ? `<bdi>${practice.email}</bdi>` : ''}
          ${whatsapp ? `<a href="https://wa.me/${whatsapp}" rel="noreferrer">WhatsApp ${arrow}</a>` : ''}
        </div>
      </address>
      ${demo ? `<small>${t.contactDemo}</small>` : ''}
    </div>
    ${picture('room2',t.rooms[2],'fetchpriority="high"')}
  </section>
</main>`, 'room2');
}

for (const lang of languages) {
  for (const [slug,render] of [['studio',studioPage],['contact',contactPage]]) {
    await mkdir(lang+'/'+slug,{recursive:true});
    await writeFile(lang+'/'+slug+'/index.html',render(lang));
  }
  await mkdir(lang, {recursive:true});
  await writeFile(lang + '/index.html', home(lang));
  for (const [index, slug] of slugs.entries()) {
    const directory = lang + '/projects/' + slug;
    await mkdir(directory, {recursive:true});
    await writeFile(directory + '/index.html', project(lang, slug, index));
  }
}

await writeFile('index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><title>SENARA</title><link rel="canonical" href="${site}/en/"><meta http-equiv="refresh" content="0;url=/en/"><a href="/en/">English</a> · <a href="/id/" lang="id">Indonesia</a> · <a href="/ar/" lang="ar">العربية</a></html>\n`);
if (site) {
  await writeFile('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + languages.flatMap(lang => routes.map(slug => `<url><loc>${escape(site + url(lang, slug))}</loc></url>`)).join('') + '</urlset>\n');
  await writeFile('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
} else {
  await rm('sitemap.xml',{force:true});
  await rm('robots.txt',{force:true});
}
