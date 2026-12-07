(()=>{
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = $('intro'), card = $('card'), nav = $('nav');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Monogram: load the logo file once and inline it so it can take any brand colour (gold on the seal, ivory on film, maroon on paper) */
const MONO = 'assets/logo/unify-monogram.svg?v=10';
fetch(MONO).then(r => r.ok ? r.text() : Promise.reject()).then(txt => {
  const svg = txt.replace(/<\?xml[^>]*>/,'')
    .replace(/fill="(?!none)[^"]*"/g,'fill="currentColor"')
    .replace(/fill:\s*#[0-9a-fA-F]{3,6}/g,'fill:currentColor');
  document.querySelectorAll('.mono').forEach(el => {
    el.innerHTML = svg;
    const s = el.querySelector('svg'); if (s){ s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('aria-hidden','true'); s.setAttribute('preserveAspectRatio','xMidYMid meet'); }
  });
}).catch(() => {
  document.querySelectorAll('.mono').forEach(el => { el.innerHTML = '<img alt="" src="assets/logo/unify-monogram-ivory.svg?v=10">'; });
});

/* ── Hero film: Jal Mahal, looped. Phones get the lighter 720px file ── */
const vids = [$('vidA')]; let cur = 0;
const small = matchMedia('(max-width: 760px)').matches;
vids[0].src = `assets/video/jaipur${small ? '-m' : ''}.mp4`;
function playClip(i){
  const v = vids[i];
  const p = v.play(); if (p && p.catch) p.catch(()=>{});
  v.classList.add('on'); cur = i;
}
vids[0].classList.add('on');
vids[0].addEventListener('error', () => { $('hero').style.background = '#1d1411 url(assets/video/jaipur-poster.jpg) center/cover'; });

/* ── Hero slideshow: one slide per destination category, crossfading (opacity only) every 7 s.
   Slide 1 is the film the invitation card hands off to. Reduced motion shows slide 1 only. ── */
const slides = [...document.querySelectorAll('#hero .slide')]; let si = 0, slideT = null;
const playV = v => { const p = v.play(); if (p && p.catch) p.catch(()=>{}); };
function showSlide(i){
  const prev = slides[si], next = slides[i]; if (prev === next) return; si = i;
  if (next.tagName === 'VIDEO'){ if (!next.getAttribute('src') && next.dataset.src) next.src = `assets/video/${next.dataset.src}${small ? '-m' : ''}.mp4`; playV(next); }
  next.classList.add('on'); prev.classList.remove('on');
  if (prev.tagName === 'VIDEO') setTimeout(() => { if (!prev.classList.contains('on')) prev.pause(); }, 1700);
}
function runSlides(on){
  if (on && (slideT || reduce || slides.length < 2)) return;
  clearInterval(slideT); slideT = on ? setInterval(() => showSlide((si + 1) % slides.length), 7000) : null;
}
const heroPlay = on => { const v = slides[si]; if (v.tagName === 'VIDEO') { if (on) { if (v.paused) playV(v); } else if (!v.paused) v.pause(); } runSlides(on); };

/* ── Invitation sequence ── */
let opening = false;
function enter(){
  intro.classList.add('gone');
  document.body.classList.add('entered');
  document.documentElement.style.overflow = '';
  onScroll();
}
async function open(){
  if (opening) return; opening = true;
  clearTimeout(autoT);
  playClip(0);
  if (reduce){ intro.style.transition='opacity .3s'; intro.style.opacity='0'; await wait(300); enter(); return; }
  intro.classList.add('open');                  // seal splits, hint fades
  await foldFlap();                              // flap folds up and back
  await pull();                                  // card slides out and keeps rising until it is the screen
  const f = intro.animate([{opacity:1},{opacity:0}], {duration:450, easing:'ease-out', fill:'forwards'});
  await f.finished;
  enter();
}
const ease = t => -(Math.cos(Math.PI*t) - 1)/2;   // gentle sine in-out: no sudden burst mid-pull
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };
const SEAL_OPEN = 'translate(-50%,-38%) rotate(-8deg)';

/* The flap folds flat over its top edge (no 3D, so nothing slices through the card).
   Outside face shows until it is edge-on, then the inside of the flap. Resolves just before the fold lands so the pull overlaps it. */
function foldFlap(){
  const flap = $('flap'), FD = 820, opt = {duration:FD, easing:'cubic-bezier(.5,0,.25,1)', fill:'forwards'};
  flap.animate([{transform:'scaleY(1)'},{transform:'scaleY(-1)'}], opt);
  const out = [{opacity:1},{opacity:1, offset:.5},{opacity:0, offset:.501},{opacity:0}];
  const inn = [{opacity:0},{opacity:0, offset:.5},{opacity:1, offset:.501},{opacity:1}];
  flap.querySelectorAll('.flap-face,.flap-line,.seal-top').forEach(el => el.animate(out, opt));
  flap.querySelector('.flap-in').animate(inn, opt);
  return wait(FD - 120).then(() => { flap.style.zIndex = 1; });
}

/* One unbroken motion, sampled from a single curve: the card's top edge travels steadily to the top of the screen
   while the envelope sinks and fades; growth eases in from zero, so there is no second "pop". */
function pull(){
  const r = card.getBoundingClientRect();
  const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.03;
  const dx = innerWidth/2 - (r.left + r.width/2), ty = -r.top;
  card.style.zIndex = 2;
  const D = 3000, N = 60;
  const K = {card:[], inner:[], front:[], back:[], flap:[], seal:[]};
  for (let i = 0; i <= N; i++){
    const t = i/N, p = ease(t), g = Math.pow(ss(.08, 1, p), 1.35), drop = ss(.06, .55, p), o = +(1 - drop).toFixed(4), y = (drop*34).toFixed(2);
    K.card.push({offset:t, transform:`translate(${(dx*g).toFixed(2)}px,${(ty*p).toFixed(2)}px) scale(${(1 + (s - 1)*g).toFixed(4)})`});
    K.inner.push({offset:t, opacity:+(1 - ss(.22, .55, p)).toFixed(4)});
    K.front.push({offset:t, opacity:o, transform:`translateY(${y}%)`});
    K.back.push({offset:t, opacity:o, transform:`translateY(${y}%)`});
    K.flap.push({offset:t, opacity:o, transform:`translateY(${(drop*60).toFixed(2)}%) scaleY(-1)`});
    K.seal.push({offset:t, opacity:o, transform:`${SEAL_OPEN} translateY(${(drop*140).toFixed(2)}%)`});
  }
  const opt = {duration:D, fill:'forwards'};
  const q = sel => intro.querySelector(sel);
  q('.env-front').animate(K.front, opt);
  q('.env-back').animate(K.back, opt);
  $('flap').animate(K.flap, opt);
  q('.seal-bot').animate(K.seal, opt);
  q('.card-inner').animate(K.inner, opt);
  return card.animate(K.card, opt).finished;
}
function resetIntro(){
  intro.getAnimations({subtree:true}).forEach(a => { if (!(window.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); });
  intro.className = 'intro'; intro.removeAttribute('style'); card.removeAttribute('style'); $('flap').removeAttribute('style');
  opening = false; document.documentElement.style.overflow = 'hidden';
  runSlides(false); showSlide(0);
  document.body.classList.remove('entered');
  location.hash = '#home'; scrollTo(0,0);
  autoT = setTimeout(open, 9000);
}
$('sealBtn').addEventListener('click', open);
$('env').addEventListener('click', open);
$('skip').addEventListener('click', ()=>{ clearTimeout(autoT); opening = true; playClip(0); enter(); });
addEventListener('keydown', e=>{ if (!intro.classList.contains('gone') && (e.key==='Enter' || e.key===' ')) { e.preventDefault(); open(); } });
$('replay').addEventListener('click', resetIntro);

let autoT;
document.documentElement.style.overflow = 'hidden'; autoT = setTimeout(open, 9000);

/* ── Header: clear over the film, solid on paper ── */
const views = ['home','about','services','destinations','royal','coast','ghats','quiz','process','work','gallery','investment','enquire','faq','meaning','terms'];
const moved = {experiences:'services', portfolio:'work'};   // old prototype links
const anchors = {standard:'services', occasions:'services', serve:'about', form:'enquire'};   // section → its page
let page = 'home';
const invite = $('invite'), fab = $('enqFab');
function onScroll(){
  const h = innerHeight;
  nav.classList.toggle('solid', page !== 'home' || scrollY > h - 70);
  // the white card rises inside the pocket as the pocket comes up
  const q = page === 'home' ? Math.min(1, Math.max(0, scrollY / h)) : 1;
  invite.style.setProperty('--lift', ((1 - q) * 160).toFixed(1) + 'px');
  if (page === 'home') heroPlay(scrollY <= h * 1.3 && document.body.classList.contains('entered'));   // pause once the pocket covers the film
  fab.classList.toggle('on', document.body.classList.contains('entered') && page !== 'enquire' && (page !== 'home' || scrollY > h * .55));
}
addEventListener('scroll', onScroll, {passive:true});

function route(){
  const h = location.hash.slice(1);
  if (moved[h]) { location.replace('#' + moved[h]); return; }
  page = views.includes(h) ? h : (anchors[h] || 'home');
  views.forEach(v=>$('v-'+v).classList.toggle('on', v===page));
  const navPage = {royal:'destinations', coast:'destinations', ghats:'destinations', quiz:'destinations', meaning:'services'}[page] || page;
  document.querySelectorAll('nav.links a, .menu-links a').forEach(a=>{ if (a.getAttribute('href')==='#'+navPage) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  $('ctaBand').hidden = page === 'enquire';
  document.body.classList.toggle('inner', page !== 'home');
  closeMenu(false); closePanel(false); closeLb(false);
  scrollTo({top:0, behavior:'instant'}); onScroll();   // resets --lift before any section is measured
  if (anchors[h]) { const el = $(h); if (el) scrollTo({top: el.getBoundingClientRect().top + scrollY - nav.offsetHeight - 16, behavior:'instant'}); }   // reading the rect forces layout of the newly shown page
  if (page !== 'home'){ slides.forEach(v => { if (v.tagName === 'VIDEO') v.pause(); }); runSlides(false); }
  onScroll();
}

/* Focus trap shared by the menu, the panel and the viewer */
function trap(box, e){
  const f = [...box.querySelectorAll('button, a[href], input, select, textarea')].filter(el => !el.disabled && el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
}
const lock = () => document.body.classList.toggle('menu-open', !menu.hidden || !panel.hidden || !lb.hidden);

/* ── Menu: full-screen paper overlay listing every page ── */
const menu = $('menu'), mb = $('menuBtn');
function openMenu(){
  menu.hidden = false; void menu.offsetWidth; menu.classList.add('on');   // reflow, so the fade starts from 0
  lock(); mb.setAttribute('aria-expanded', 'true');
  (menu.querySelector('[aria-current]') || menu.querySelector('.menu-links a')).focus();
}
function closeMenu(refocus = true){
  if (menu.hidden) return;
  menu.classList.remove('on'); mb.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!menu.classList.contains('on')) { menu.hidden = true; lock(); } }, reduce ? 0 : 350);
  if (refocus) mb.focus();
}
mb.addEventListener('click', openMenu);
$('menuClose').addEventListener('click', () => closeMenu());
// a link to the page already open does not fire hashchange, so close the menu here too
menu.querySelectorAll('.menu-links a').forEach(a => a.addEventListener('click', () => { if (a.getAttribute('href') === '#' + page) closeMenu(); }));

/* ── Enquire tab + side panel ── */
const panel = $('enqPanel'), scrim = $('enqScrim');
function openPanel(){
  panel.hidden = false; scrim.hidden = false; void panel.offsetWidth; panel.classList.add('on'); scrim.classList.add('on');
  fab.setAttribute('aria-expanded', 'true'); lock();
  $('q-name').focus();
}
function closePanel(refocus = true){
  if (panel.hidden) return;
  panel.classList.remove('on'); scrim.classList.remove('on'); fab.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!panel.classList.contains('on')) { panel.hidden = true; scrim.hidden = true; lock(); } }, reduce ? 0 : 400);
  if (refocus) fab.focus();
}
fab.addEventListener('click', openPanel);
$('enqClose').addEventListener('click', () => closePanel());
scrim.addEventListener('click', () => closePanel());
$('enqFull').addEventListener('click', () => { if (page === 'enquire') closePanel(false); });
$('enqQuick').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('q-name').value.trim(), em = $('q-email').value.trim(), note = $('quickNote');
  if (!name || !/.+@.+\..+/.test(em)) { note.textContent = 'Add your names and a valid email so we can reply.'; return; }
  note.textContent = `Thank you, ${name}. This prototype doesn't send enquiries yet; on the live site a planner replies to arrange your call.`;
});

/* ── Gallery: [ratio, kind, caption, src?, alt?]. src is the path without extension: src.jpg (1600px) and src-m.jpg (800px).
   Films have no src yet and stay placeholders. The home strip takes the first 9 photos and the 3 films, so order matters. ── */
const G = [
  ['tall','Rituals','Pheras by the sacred fire','assets/gallery/g01','The couple seated at the sacred fire during the pheras'],
  ['wide','Décor','A canopy of roses and crystal','assets/gallery/g02','A mandap canopy of red roses and crystal strands'],
  ['wide','Families','Under the sparklers','assets/gallery/g03','Bride and groom raise their joined hands beneath falling sparks'],
  ['tall','Rituals','The baraat arrives','assets/gallery/g04','The groom arrives on a white horse under a ceremonial umbrella'],
  ['wide','Venues','A garden set for the evening','assets/gallery/g05','A lawn with hanging floral strands and pink seating'],
  ['tall','Rituals','Mehendi','assets/gallery/g06','The bride in pink and yellow, laughing at her mehendi'],
  ['wide','Families','Petals and colour at the haldi','assets/gallery/g07','Family dancing in a shower of petals and coloured powder'],
  ['tall','Décor','Marigold strings','assets/gallery/g08','Strings of red and white flowers hung from the ceiling'],
  ['wide','Rituals','Vows beneath a chandelier canopy','assets/gallery/g09','The couple face each other beneath a chandelier of flowers'],
  ['wide','Films','Wedding film'], ['sq','Films','Sangeet film'], ['wide','Films','Highlights'],
  ['tall','Décor','A table laid in gold','assets/gallery/g13','A long dinner table with gold chairs and a runner of flowers'],
  ['wide','Venues','A path through arches of colour','assets/gallery/g14','A pink path under arches of paper fans and flowers at dusk'],
  ['tall','Rituals','The ring exchange','assets/gallery/g15','A couple exchanging rings in the evening garden'],
  ['wide','Families','Family portrait','assets/gallery/g16','A family in red and gold before a marigold backdrop'],
  ['tall','Rituals','The bride’s entrance','assets/gallery/g17','The bride descends the stairs with torch-bearers on either side'],
  ['wide','Rituals','The baraat, in full voice','assets/gallery/g18','Guests in saafas dancing through the baraat'],
  ['wide','Families','Sangeet night','assets/gallery/g19','Women in bright lehengas dancing under stage lights'],
  ['wide','Families','Garba','assets/gallery/g20','Guests in chaniya cholis dancing garba on the lawn'],
  ['wide','Venues','A ceremony lawn','assets/gallery/g21','A lilac aisle between white seating on an open lawn'],
  ['wide','Décor','A stage in gold','assets/gallery/g22','A gold and white reception stage beneath a crown of lights'],
  ['wide','Venues','Blue jaali by the pool','assets/gallery/g23','A blue jaali walkway leading to a poolside lawn'],
  ['tall','Décor','A home dressed for the wedding','assets/gallery/g24','A doorway framed in marigolds and leaves at the family home']
];
const esc = t => String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
const tileHTML = ([ratio, kind, cap, src, alt], i) => {
  const film = kind === 'Films', photo = src && !film;
  return `<button type="button" class="tile ${ratio}${film?' film':''}${photo?' has-img':''}" data-i="${i}" data-kind="${kind}" data-cap="${esc(cap)}"${photo?` data-src="${src}.jpg" data-alt="${esc(alt||cap)}"`:''}${film&&src?` data-src="${src}" data-type="video"`:''} aria-label="${esc(cap)}${photo?'':`, ${film?'film':'photo'} to come`}. Open in viewer">`
    + (photo ? `<img src="${src}-m.jpg" srcset="${src}-m.jpg 800w, ${src}.jpg 1600w" sizes="(max-width:640px) 50vw, 25vw" alt="${esc(alt||cap)}" loading="lazy" decoding="async">`
             : `<span class="tag">${kind}<span class="tc"> · ${film?'film':'photo'} to come</span></span>`)
    + (film ? '<span class="play" aria-hidden="true"></span>' : '') + '</button>';
};
const photos = G.map((g, i) => [g, i]).filter(([g]) => g[1] !== 'Films').slice(0, 9), films = G.map((g, i) => [g, i]).filter(([g]) => g[1] === 'Films').slice(0, 3);
const homeSet = [...photos.slice(0,3), films[0], ...photos.slice(3,6), films[1], ...photos.slice(6), films[2]];
$('homeGallery').innerHTML = homeSet.map(([g, i]) => tileHTML(g, i)).join('');
$('galleryGrid').innerHTML = G.map(tileHTML).join('');
/* Strips: arrows scroll the strip that follows them by most of its width; swipe and trackpad scroll natively */
document.querySelectorAll('.strip-nav').forEach(n => {
  const s = n.closest('section').querySelector('.strip');
  n.querySelector('.prev').addEventListener('click', () => s.scrollBy({left: -s.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth'}));
  n.querySelector('.next').addEventListener('click', () => s.scrollBy({left: s.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth'}));
});
document.querySelectorAll('.gfilter button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.gfilter button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const k = b.dataset.k;
  $('galleryGrid').querySelectorAll('.tile').forEach(t => { t.hidden = k !== 'All' && t.dataset.kind !== k; });
}));

/* ── Viewer: any tile inside [data-gallery] ── */
const lb = $('lb'); let lbSet = [], lbI = 0, lbFrom = null;
function showLb(){
  const t = lbSet[lbI], kind = t.dataset.kind, src = t.dataset.src;
  $('lbStage').innerHTML = src ? (t.dataset.type === 'video' ? `<video src="${src}" controls autoplay playsinline></video>` : `<img src="${src}" alt="${t.dataset.alt || t.dataset.cap}">`)
    : `<div class="plate ${t.classList.contains('tall')?'tall':t.classList.contains('wide')?'wide':'sq'}"><span class="tag">${kind} · ${kind==='Films'?'film':'photo'} to come</span></div>`;
  $('lbCap').textContent = t.dataset.cap; $('lbCount').textContent = `${lbI + 1} / ${lbSet.length}`;
}
function openLb(tile){
  lbFrom = tile; lbSet = [...tile.closest('[data-gallery]').querySelectorAll('.tile:not([hidden])')]; lbI = lbSet.indexOf(tile);
  showLb(); lb.hidden = false; void lb.offsetWidth; lb.classList.add('on'); lock(); $('lbClose').focus();
}
function closeLb(refocus = true){
  if (lb.hidden) return;
  lb.classList.remove('on'); $('lbStage').innerHTML = '';
  setTimeout(() => { if (!lb.classList.contains('on')) { lb.hidden = true; lock(); } }, reduce ? 0 : 300);
  if (refocus && lbFrom) lbFrom.focus();
}
const step = d => { lbI = (lbI + d + lbSet.length) % lbSet.length; showLb(); };
document.addEventListener('click', e => { const t = e.target.closest('[data-gallery] .tile'); if (t) openLb(t); });
$('lbClose').addEventListener('click', () => closeLb());
$('lbPrev').addEventListener('click', () => step(-1));
$('lbNext').addEventListener('click', () => step(1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
let sx = null;
lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, {passive:true});
lb.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); sx = null; });

/* Keyboard for every overlay: Esc closes, Tab stays inside, arrows move the viewer */
addEventListener('keydown', e => {
  const box = !lb.hidden ? lb : !panel.hidden ? panel : !menu.hidden ? menu : null;
  if (!box) return;
  if (e.key === 'Escape') { box === lb ? closeLb() : box === panel ? closePanel() : closeMenu(); }
  else if (e.key === 'Tab') trap(box, e);
  else if (box === lb && e.key === 'ArrowRight') step(1);
  else if (box === lb && e.key === 'ArrowLeft') step(-1);
});

/* ── Counters: count up once, when the row comes into view ── */
const counters = document.querySelectorAll('[data-count]');
if (!reduce && 'IntersectionObserver' in window){
  counters.forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); });
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    const el = en.target, to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    const run = now => { const k = Math.min(1, (now - t0) / 1800), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = v + suf; if (k < 1) requestAnimationFrame(run); };
    requestAnimationFrame(run);
  }), {threshold:.6});
  counters.forEach(el => io.observe(el));
}

/* ── Destination quiz: eleven places, scored on setting, feel, roots, what guests remember, scale and season ── */
const ROYAL = ['Udaipur','Jodhpur','Jaipur','Vadodara'], COAST = ['Goa','Diu','Kerala'], HILLS = ['The Himalayas','Mussoorie'], SMALL = ['Diu','Mussoorie','The Himalayas','Rishikesh'];
const CAT = name => ROYAL.includes(name) ? 'Royal & Heritage' : COAST.includes(name) ? 'Sand & Still Waters' : 'Mountains & Sacred Ghats';
const DEST = {
  'Udaipur':       {line:'Palaces that float on still water',            season:'October to March',                     months:['oct','win','mar']},
  'Jodhpur':       {line:'Grandeur beneath the gaze of Mehrangarh',      season:'October to March',                     months:['oct','win','mar']},
  'Jaipur':        {line:'Courtyards in rose and gold',                  season:'October to March',                     months:['oct','win','mar']},
  'Vadodara':      {line:'Royal splendour with Gujarati warmth',         season:'November to February',                 months:['win']},
  'Goa':           {line:'Golden shores and nights that linger',         season:'November to February',                 months:['win']},
  'Diu':           {line:'A hidden coast, intimate and untouched',       season:'November to February',                 months:['win']},
  'Kerala':        {line:'Palm-fringed lagoons and gentle time',         season:'September to March',                   months:['sep','oct','win','mar']},
  'The Himalayas': {line:'Pheras framed by snow-capped peaks',           season:'April to June, September to November', months:['sum','sep','oct']},
  'Mussoorie':     {line:'A celebration among the clouds',               season:'March to June, September to November', months:['mar','sum','sep','oct']},
  'Rishikesh':     {line:'The Ganga and the foothills',                  season:'September to April',                   months:['sep','oct','win','mar']},
  'Banaras':       {line:'Vows in the glow of the evening aarti',        season:'October to March',                     months:['oct','win','mar']}
};
// Points per answer. Tune these with Neel: each table lists the places that score for an answer.
const SETTING  = {palace:{Udaipur:3, Jodhpur:3, Jaipur:3, Vadodara:3}, heritage:{Vadodara:3, Jaipur:2, Udaipur:2}, beach:{Goa:3, Diu:3}, backwater:{Kerala:3},
                  mountain:{'The Himalayas':3, Mussoorie:3}, river:{Rishikesh:3, Banaras:3}};
const FEEL     = {royal:{Udaipur:3, Jodhpur:3, Jaipur:3, Vadodara:3}, relaxed:{Goa:3, Diu:3, Kerala:3}, serene:{Diu:3, Kerala:3, Mussoorie:3, 'The Himalayas':3},
                  spiritual:{Rishikesh:3, Banaras:3, 'The Himalayas':3}, home:{Vadodara:3}};
const ROOTS    = {north:[...ROYAL.slice(0,3), 'The Himalayas', 'Mussoorie', 'Rishikesh', 'Banaras'], west:['Vadodara','Goa','Diu','Udaipur'], south:['Kerala']};
const REMEMBER = {grandeur:ROYAL, scenery:[...COAST, ...HILLS], rituals:['Banaras','Rishikesh','Vadodara'], family:['Vadodara','Udaipur']};
const MAX = 3 + 3 + 2 + 2 + 1 + 2;
function rankQuiz(a){
  return Object.keys(DEST).map(name => {
    const d = DEST[name], inSeason = a.month === 'any' || d.months.includes(a.month);
    const rootsMatch = a.roots === 'any' || ROOTS[a.roots].includes(name);
    let s = (SETTING[a.setting][name] || 0)
          + Math.min(3, (FEEL[a.feel][name] || 0) + (a.feel === 'home' && a.roots !== 'any' && rootsMatch ? 2 : 0))   // a homecoming also favours your roots
          + (rootsMatch ? 2 : 0)
          + (REMEMBER[a.remember].includes(name) ? 2 : 0)
          + (inSeason ? 2 : -2);
    if (SMALL.includes(name)) s += (a.guests === 's' || a.guests === 'm') ? 1 : -1;
    else if (ROYAL.includes(name) && (a.guests === 'l' || a.guests === 'xl')) s += 1;
    return {name, pct: Math.max(8, Math.round(s / MAX * 100)), inSeason};   // 8% floor: no "0% match"
  }).sort((x, y) => (y.inSeason - x.inSeason) || (y.pct - x.pct));   // in-season places always come first
}
const GUESTS = {s:'Up to 100', m:'100 to 250', l:'250 to 400', xl:'More than 400'};
let quiz = null;
const row = (d, top) => `<li><strong>${d.name}</strong><span>${DEST[d.name].line} · ${DEST[d.name].season}</span><em>${d.pct < 25 ? 'A distant match' : `${d.pct}% match`}</em>${top || !d.inSeason ? `<span class="tagline">${top ? 'Your closest match' : ''}${top && !d.inSeason ? ' · ' : ''}${!d.inSeason ? 'Best enjoyed in another season' : ''}</span>` : ''}</li>`;
$('quizForm').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target), a = Object.fromEntries(['guests','month','setting','feel','roots','remember'].map(k => [k, fd.get(k)])), out = $('quizOut');
  if (Object.values(a).some(v => v === null)){ out.innerHTML = '<p class="note">Answer all six questions, and we’ll find your perfect match.</p>'; return; }
  const r = rankQuiz(a); quiz = {a, r, email: quiz && quiz.email};
  out.innerHTML = `<span class="label">Your destinations</span>
    <ol>${row(r[0], true)}</ol>
    <div class="gated${quiz.email ? ' open' : ''}" id="gated"><ol aria-hidden="${quiz.email ? 'false' : 'true'}">${r.slice(1).map(d => row(d)).join('')}</ol>
      <div class="gate" id="gate"><label>Share your email to see every destination we’ve matched for you<input type="email" id="gateEmail" autocomplete="email" placeholder="you@example.com"></label><button type="button" class="link" id="gateBtn">Show all my destinations <span class="ar">→</span></button><p class="note" id="gateNote" role="status">${quiz.email ? 'Thank you. Your planner will be in touch with a shortlist chosen for you.' : ''}</p></div>
    </div>
    <p class="muted small" id="quizPromise"${quiz.email ? ' hidden' : ''}>Your planner will follow with a shortlist of venues, chosen just for you.</p>
    <a class="link" href="#enquire" id="quizToForm">Begin your enquiry <span class="ar">→</span></a>`;
  $('gateBtn').addEventListener('click', unlock);
  $('gateEmail').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); unlock(); } });
  $('quizToForm').addEventListener('click', () => {   // carry the matched categories, guest count and email into the enquiry form
    const picks = (quiz.email ? quiz.r.slice(0, 3) : [quiz.r[0]]).map(d => CAT(d.name));   // the categories of the results as shown
    document.querySelectorAll('#f-dests input').forEach(i => { i.checked = picks.includes(i.value); });
    $('f-guests').value = GUESTS[quiz.a.guests];
    if (quiz.email) $('f-email').value = quiz.email;
  });
});
function unlock(){
  const em = $('gateEmail').value.trim();
  if (!/.+@.+\..+/.test(em)) { $('gateNote').textContent = 'Please add a valid email to continue.'; return; }
  quiz.email = em;   // prototype: the email is not stored or sent anywhere
  const g = $('gated'); g.classList.add('open'); g.querySelector('ol').setAttribute('aria-hidden', 'false');
  $('gateNote').textContent = 'Thank you. Your planner will be in touch with a shortlist chosen for you.';
  $('quizPromise').hidden = true;   // one thank-you line, not two
}

$('enqForm').addEventListener('submit', e=>{
  e.preventDefault();
  const name = $('f-name').value.trim(), em = $('f-email').value.trim(), note = $('formNote');
  if (!name || !/.+@.+\..+/.test(em)) { note.textContent = 'Add your names and a valid email so we can reply.'; return; }
  note.textContent = `Thank you, ${name}. This prototype doesn't send enquiries yet; on the live site this goes straight to the Unify team, and a planner replies within two business hours.`;
});

/* Routing runs last: it calls closePanel() and closeLb(), defined above */
addEventListener('hashchange', route); route();
})();
