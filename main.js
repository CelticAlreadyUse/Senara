import { locales } from './src/content.js';

const lang = document.documentElement.lang;
const text = locales[lang];
const projects = ['villa-aruna', 'canopy-house', 'sela-residence'];
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const project = $('#main').dataset.project;
const money = new Intl.NumberFormat(lang, {style:'currency', currency:'IDR', maximumFractionDigits:0});
const number = new Intl.NumberFormat(lang);

function readSession(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) ?? {}; }
  catch { return {}; }
}

const draft = readSession('senara-brief');
const modelState = readSession('senara-villa');
function storeSession(key,value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Keep the current draft in memory when storage is unavailable. */ }
}
const save = () => storeSession('senara-brief',draft);
const saveModel = () => storeSession('senara-villa',modelState);

const menu = $('#menu');
const nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
for (const link of all('.languages a')) {
  if (location.hash) link.hash = location.hash;
  link.addEventListener('click',()=>{
    const model=$('#model')?.getBoundingClientRect();
    if (model && model.top<innerHeight*.35 && model.bottom>innerHeight*.6) link.hash='model';
  });
  window.addEventListener('hashchange', () => { link.hash = location.hash; });
}

const featured = $('#featured');
if (featured) {
  const slides = all('.scenes img');
  let current = 0;
  function slide(offset) {
    current = (current + offset + slides.length) % slides.length;
    slides.forEach((image,i) => {
      image.classList.toggle('active',i === current);
      image.setAttribute('aria-hidden',String(i !== current));
    });
    const [name,place] = text.catalog[current];
    featured.href = current === 0 ? '#model' : '/' + lang + '/projects/' + projects[current] + '/';
    featured.querySelector('b').textContent = name;
    featured.querySelector('small').textContent = place;
    $('#prev').setAttribute('aria-label',text.catalog[(current + 2) % 3][0]);
    $('#next').setAttribute('aria-label',text.catalog[(current + 1) % 3][0]);
  }
  $('#prev').addEventListener('click',() => slide(-1));
  $('#next').addEventListener('click',() => slide(1));
  $('.controls').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    slide((event.key === 'ArrowLeft' ? -1 : 1) * (lang === 'ar' ? -1 : 1));
  });
}

const dialog = $('#modal');
const content = $('#content');

function estimate(values) {
  if (!values.area || !values.budget) return '';
  return money.format(Number(values.area)*Number(values.budget));
}
$('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

const {email:destination,whatsapp}=document.body.dataset;
const simulation=!destination && !whatsapp;
function progress(step) {
  return `<ol class="progress">${text.steps.map((name,i)=>`<li ${step===i ? 'aria-current="step"' : ''}>${i+1} · ${name}</li>`).join('')}</ol>`;
}
function changeStep() {
  dialog.scrollTop=0;
  if (dialog.open) $('#brief-title').focus({preventScroll:true});
}
function briefForm() {
  const options = items => items.map((label,i) => `<option value="${i}">${label}</option>`).join('');
  content.innerHTML = `
    ${progress(0)}<h2 id="brief-title" tabindex="-1">${text.brief}</h2>
    <p>${text.briefText}</p>
    <form>
      <label>${text.kind}<select name="type">${options(text.kinds)}</select></label>
      <label>${text.inspired}<select name="reference">
        <option value="">${text.none}</option>
        ${options(text.catalog.map(entry=>entry[0]))}
      </select></label>
      <div class="reference wide" hidden>
        <img alt=""><div><strong></strong><p></p></div>
      </div>
      <label>${text.site} (${text.required})<input required name="site" maxlength="100" placeholder="${text.siteHint}" pattern=".*\\S.*" dir="auto"></label>
      <label>${text.timeline}<select name="timeline">${options(text.dates)}</select></label>
      <label>${text.area}<input name="area" type="number" inputmode="decimal" min="1" max="100000" step="any" placeholder="${text.optional}"></label>
      <label>${text.budget}<input name="budget" type="number" inputmode="numeric" min="1" max="999999999" placeholder="${text.optional}"></label>
      <output class="wide"></output>
      <label class="wide">${text.vision}<textarea name="vision" rows="3" maxlength="1500" dir="auto"></textarea></label>
      <button class="dark wide">${text.next} <span aria-hidden="true">↗</span></button>
    </form>`;
  const form = content.querySelector('form');
  const fields = form.elements;
  const reference = form.querySelector('.reference');
  for (const element of fields) {
    if (element.name && typeof draft[element.name] === 'string') element.value = draft[element.name];
  }
  function update() {
    Object.assign(draft,Object.fromEntries(new FormData(form)));
    const total = fields.area.validity.valid && fields.budget.validity.valid && estimate(draft);
    form.querySelector('output').textContent = total ? text.estimate + ' · ' + total : '';
    fields.vision.placeholder=text.visionHints[draft.type];
    const entry=text.catalog[draft.reference];
    reference.hidden=!entry;
    if (entry && reference.dataset.project!==draft.reference) {
      reference.dataset.project=draft.reference;
      reference.querySelector('img').src='/assets/'+['aruna','canopy','sela'][draft.reference]+'.webp';
      reference.querySelector('strong').textContent=entry[0]+' · '+entry[1];
      reference.querySelector('p').textContent=text.approach[draft.reference][0];
    }
    save();
  }
  fields.type.addEventListener('input',()=>{draft.choseType=true;});
  fields.reference.addEventListener('input',()=>{
    if (!draft.choseType) fields.type.value=fields.reference.value==='1' ? '3' : '0';
  });
  form.addEventListener('input',update);
  form.addEventListener('submit',event => {
    event.preventDefault();
    update();
    consultation();
  });
  update();
  changeStep();
}

function consultation() {
  // Derive the business date in Bali without using the visitor's local offset.
  const tomorrow=new Date(Date.now()+32*3600000);
  const minDate=tomorrow.toISOString().slice(0,10);
  const slots=['09:00','10:30','13:00','14:30','16:00'];
  content.innerHTML=`${progress(1)}
    <h2 id="brief-title" tabindex="-1">${text.meet}</h2>
    <p>${text.welcome}</p>
    <form>
      <label>${text.name}<input name="client" required autocomplete="name" maxlength="100" pattern=".*\\S.*" dir="auto"></label>
      <label>${text.email}<input type="email" required name="email" autocomplete="email" maxlength="254" dir="ltr"></label>
      <label class="wide">${text.mode}<select name="mode">${text.modes.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></label>
      <label>${text.date}<input name="date" type="date" min="${minDate}" required aria-describedby="schedule-hint"></label>
      <label>${text.timeSlot}<select name="slot" dir="ltr">${slots.map(v=>`<option>${v}</option>`).join('')}</select></label>
      <div class="wide"><p id="schedule-hint">${text.scheduleHint}</p><p class="handoff">${simulation?text.preview:text.sendHint}</p></div>
      <div class="wide step-actions"><button class="link" type="button" id="back">${text.previous}</button>
      <button class="dark" type="submit">${text.review} ↗</button></div>
    </form>`;
  const form=content.querySelector('form');
  const date=form.elements.date;
  for (const field of form.elements) {
    if (field.name && typeof draft[field.name]==='string') field.value=draft[field.name];
  }
  function update() {
    const day=date.valueAsDate?.getUTCDay();
    date.setCustomValidity(day===6||day===0 ? text.invalid : '');
    Object.assign(draft,Object.fromEntries(new FormData(form)));
    save();
  }
  update();
  form.oninput=update;
  form.onsubmit=event=>{
    event.preventDefault();
    update();
    if (form.reportValidity()) briefSummary();
  };
  $('#back').onclick=briefForm;
  changeStep();
}

function briefSummary(complete=false) {
  content.innerHTML = `${complete ? '<div class="eyebrow">SENARA</div>' : progress(2)}
    <h2 id="brief-title" tabindex="-1">${complete ? text.done : text.summary}</h2>
    <p class="handoff" role="status">${complete ? text.receipt : simulation ? text.preview : text.sendHint}</p>
    <dl class="summary"></dl>
    ${complete ? '' : `<div class="step-actions">
      <button class="link" id="back">${text.previous}</button>
      ${simulation ? `<button class="dark" id="confirm">${text.submit} ↗</button>` : ''}
      ${destination ? `<a class="dark" id="mail">${text.send} ↗</a>` : ''}
      ${whatsapp ? `<a class="dark" id="whatsapp" target="_blank" rel="noreferrer">${text.via} ↗</a>` : ''}
    </div>`}
    <div class="brief-actions">
      <button class="link" id="edit">${text.edit}</button>
      <button class="link" id="copy" aria-live="polite">${text.copy}</button>
      <a class="link" id="download" download="SENARA-${lang}.txt">${text.download}</a>
      <button class="link" id="print">${text.print}</button>
    </div>`;
  const finishes = draft.reference==='0' ? [
    [text.material, text.finishes[draft.finish]],
    [text.wood, text.woods[draft.wood]],
    [text.floor, text.floors[draft.floor]],
  ] : [];
  const rows = [
    [text.name,draft.client],[text.email,draft.email],
    [text.mode,text.modes[draft.mode]],
    [text.schedule,new Intl.DateTimeFormat(lang,{dateStyle:'full',timeZone:'UTC'}).format(new Date(draft.date+'T00:00:00Z'))+' · '+draft.slot+' WITA'],
    [text.kind,text.kinds[draft.type]],[text.site,draft.site],
    [text.timeline,text.dates[draft.timeline]],
    [text.area,draft.area && number.format(draft.area)],
    [text.budget,draft.budget && money.format(draft.budget)],
    [text.estimate,estimate(draft)],
    [text.inspired,text.catalog[draft.reference]?.[0]],
    ...finishes,[text.vision,draft.vision],
  ].filter(([,value])=>value?.trim());
  const list=content.querySelector('dl');
  for (const [name,value] of rows) {
    const term=document.createElement('dt');
    term.textContent=name;
    const description=document.createElement('dd');
    description.dir='auto';
    description.textContent=value;
    list.append(term,description);
  }
  const details = ['SENARA · '+text.summary,...rows.map(row=>row.join(' · '))].join('\n\n');
  $('#download').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(details);
  $('#edit').onclick=briefForm;
  if (!complete) {
    $('#back').onclick=consultation;
    if (simulation) $('#confirm').onclick=()=>briefSummary(true);
    if (destination) $('#mail').href='mailto:'+destination+'?subject='+encodeURIComponent('SENARA · '+text.meet)+'&body='+encodeURIComponent(details);
    if (whatsapp) $('#whatsapp').href='https://wa.me/'+whatsapp+'?text='+encodeURIComponent(details);
  }
  $('#print').onclick = () => window.print();
  const copy=$('#copy');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(details);
      copy.textContent=text.copied;
    } catch {
      window.getSelection().selectAllChildren(list);
      copy.textContent=text.manualCopy;
    }
  };
  changeStep();
}

for (const button of all('[data-brief]')) button.addEventListener('click', () => {
  if (project !== undefined) draft.reference=project;
  if (button.hasAttribute('data-aruna')) {
    draft.reference='0';
    for (const input of all('#settings input:checked')) draft[input.name]=input.value;
    if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    $('#model').classList.remove('expanded');
    $('#fullscreen').setAttribute('aria-pressed','false');
  }
  if (!draft.choseType) draft.type=draft.reference==='1' ? '3' : '0';
  setMenu(false);
  briefForm();
  dialog.showModal();
  changeStep();
});

function showRoom(index) {
  $('#view-room').href = '/' + lang + '/?view=' + (index+3) + '#model';
  modelState.room = index;
  saveModel();
  const image = $('#room');
  image.src = '/assets/room' + index + '.webp';
  image.alt = text.rooms[index];
  $('#caption').textContent = text.roomText[index];
  for (const button of all('[data-room]')) button.setAttribute('aria-pressed',String(Number(button.dataset.room) === index));
}
for (const button of all('[data-room]')) button.onclick = () => showRoom(Number(button.dataset.room));
if ($('#room') && text.rooms[modelState.room]) showRoom(modelState.room);
const compare = $('.compare input');
if (compare) {
  const update = () => compare.parentElement.style.setProperty('--pos',compare.value+'%');
  compare.addEventListener('input',update);
  update();
}

const header = $('.site-header');
function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 36);
}
window.addEventListener('scroll',updateHeader,{passive:true});
updateHeader();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }
  },{threshold:.08});
  for (const el of all('.crop,#studio img,.principal figure,#process li,.project-story,.project-cta,.room-explorer,.compare')) reveal.observe(el);
}

const model = $('#model');
if (model) {
  const canvas = model.querySelector('canvas');
  const status = $('#model-status');
  const settings = $('#settings');
  const customize = $('#customize');
  const fullscreen = $('#fullscreen');
  const camera = $('#camera');
  const stage = $('#stage');
  const light = $('#light');
  const requestedView = new URLSearchParams(location.search).get('view');
  const validView = requestedView !== null && /^\d$/.test(requestedView) && !!text.views[requestedView];
  let villa;
  const state = {
    stage: validView ? 4 : (modelState.stage ?? 4),
    light: modelState.light ?? 3,
    view: Number(validView ? requestedView : modelState.view ?? 0),
    roof:false, layers:false, plan:false
  };
  state.plan = state.view === 7;
  stage.value = state.stage;
  light.value = state.light;
  camera.value = state.view;

  const tour=$('#tour');
  const route=[0,2,3,4,6,1,0];
  let timer;
  function endTour() {
    clearTimeout(timer);
    timer=null;
    tour.setAttribute('aria-pressed','false');
    tour.querySelector('bdi').textContent=text.tourStart;
  }
  tour.onclick=()=>{
    if (timer) return endTour();
    if (!settings.hidden) panel(false);
    tour.setAttribute('aria-pressed','true');
    tour.querySelector('bdi').textContent=text.tourStop;
    let shot=0;
    function advance() {
      if (shot===route.length) return endTour();
      changeView(route[shot++]);
      timer=setTimeout(advance,shot===1 ? 2300 : 4400);
    }
    advance();
  };
  for (const event of ['pointerdown','wheel','keydown','change','click']) {
    model.addEventListener(event,e=>{
      if (timer && !tour.contains(e.target)) endTour();
    },{capture:true,passive:true});
  }
  dialog.addEventListener('beforetoggle',endTour);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) endTour()});
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) endTour();
  }).observe(model);

  function panel(open) {
    settings.hidden=!open;
    customize.setAttribute('aria-expanded',String(open));
    if (open) $('#hide-settings').focus({preventScroll:true});
    else customize.focus({preventScroll:true});
  }
  customize.onclick=()=>panel(settings.hidden);
  $('#hide-settings').onclick=()=>panel(false);
  canvas.addEventListener('pointerdown',()=>{
    if (!settings.hidden) panel(false);
  });
  function isFull() {
    return document.fullscreenElement===model || model.classList.contains('expanded');
  }
  function updateFull() {
    fullscreen.setAttribute('aria-pressed',String(isFull()));
  }
  async function toggleFull() {
    if (document.fullscreenElement===model) await document.exitFullscreen();
    else if (model.classList.contains('expanded')) model.classList.remove('expanded');
    else {
      try { await model.requestFullscreen(); }
      catch { model.classList.add('expanded'); }
    }
    updateFull();
  }
  fullscreen.onclick=toggleFull;
  document.addEventListener('fullscreenchange',updateFull);
  $('.next-projects').onclick=async event=>{
    event.preventDefault();
    if (isFull()) await toggleFull();
    location.hash='projects';
    $('#projects').scrollIntoView();
  };
  function sync(move=false,instant=false) {
    stage.value=state.stage;
    camera.value=state.view;
    $('#stage-note').textContent=text.stageText[state.stage];
    for (const button of all('[data-view][aria-pressed]')) {
      button.setAttribute('aria-pressed',String(state[button.dataset.view]));
    }
    villa.assemble(state);
    if (move) villa.changeView(state.view,instant);
    Object.assign(modelState,{stage:state.stage,light:state.light,view:state.view});
    saveModel();
  }
  function changeView(index) {
    state.view=index;
    state.plan=index===7;
    state.roof=false;
    state.layers=false;
    if (index!==0) state.stage=4;
    sync(true);
  }
  function action(key) {
    if (!villa) return;
    if (key==='zoomIn' || key==='zoomOut') return villa.zoom(key==='zoomIn' ? .78 : 1.28);
    if (key==='orbit') return villa.orbit(Math.PI/5);
    if (key==='plan') return changeView(state.plan ? 0 : 7);
    if (key==='reset') {
      state.stage=4;
      return changeView(0);
    }
    const enable=!state[key];
    state.stage=4;
    state.roof=state.layers=state.plan=false;
    state[key]=enable;
    state.view=0;
    sync(true);
  }
  for (const button of all('[data-view]')) button.onclick=()=>action(button.dataset.view);
  stage.onchange=()=>{
    state.stage=Number(stage.value);
    changeView(0);
  };
  light.onchange=()=>{
    state.light=Number(light.value);
    sync();
  };
  camera.onchange=()=>changeView(Number(camera.value));
  for (const input of all('#settings input')) {
    if (draft[input.name]===input.value) input.checked=true;
    input.onchange=()=>{
      draft[input.name]=input.value;
      draft.reference='0';
      save();
      villa.material(input.name,Number(input.value));
    };
  }
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !dialog.open) {
      if (!settings.hidden) panel(false);
      else if (model.classList.contains('expanded')) toggleFull();
      return;
    }
    if (dialog.open || !model.contains(event.target) || event.target.matches('select,input') ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    const key=event.key.toLowerCase();
    if (key==='f') toggleFull();
    if (key==='r') action('reset');
    if (event.target!==canvas || !villa) return;
    const shortcuts={'arrowleft':()=>villa.orbit(-.25),'arrowright':()=>villa.orbit(.25),
      '+':()=>villa.zoom(.78),'=':()=>villa.zoom(.78),'-':()=>villa.zoom(1.28)};
    if (Object.hasOwn(shortcuts,key)) {
      event.preventDefault();
      shortcuts[key]();
    }
  });
  function fallback() {
    endTour();
    tour.hidden=true;
    canvas.hidden=true;
    settings.hidden=true;
    model.classList.remove('interactive');
    $('.model-poster').hidden=false;
    for (const group of all('.camera-controls,.model-controls')) group.hidden=true;
    status.textContent=text.failed;
    villa=undefined;
  }
  canvas.addEventListener('webglcontextlost',fallback);
  async function start() {
    // Keep Three.js and the model off the critical path of the cover photo.
    // A jump straight to the model bypasses this wait.
    const cover=$('.scenes img.active');
    if (cover && !cover.complete && location.hash!=='#model' && !scrollY) {
      const intent=new AbortController();
      await Promise.race([
        cover.decode().catch(()=>{}),
        new Promise(resolve=>window.addEventListener('scroll',resolve,{once:true,passive:true,signal:intent.signal})),
        new Promise(resolve=>setTimeout(resolve,1800))
      ]);
      intent.abort();
    }
    status.textContent=text.loading;
    try {
      const {createVilla}=await import('./src/villa.js');
      canvas.hidden=false;
      villa=await createVilla(canvas);
      for (const input of all('#settings input:checked')) villa.material(input.name,Number(input.value));
      sync(true,true);
      for (const group of all('.camera-controls,.model-controls')) group.hidden=false;
      model.classList.add('interactive');
      tour.hidden=false;
      requestAnimationFrame(()=>{
        if (!villa) return;
        $('.model-poster').hidden=true;
        status.textContent='';
      });
    } catch (error) {
      console.warn('Villa Aruna',error.message);
      fallback();
    }
  }
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(([entry])=>{
      if (entry.isIntersecting) {
        observer.disconnect();
        start();
      }
    },{rootMargin:navigator.connection?.saveData ? '0px' : '540px 0px'});
    observer.observe(model);
  } else start();
} else if (project==='0' && location.hash==='#model') {
  location.replace('/'+lang+'/#model');
}
