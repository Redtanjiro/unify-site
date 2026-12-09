(()=>{
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = $('intro'), hero = $('hero'), nav = $('nav');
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

/* ── Hero film 1: Jal Mahal, looped. Phones get the lighter 720px file ── */
const vids = [$('vidA')]; let cur = 0;
const small = matchMedia('(max-width: 760px)').matches;
vids[0].src = `assets/video/${vids[0].dataset.clip}${small ? '-m' : ''}.mp4`;
function playClip(i){
  const v = vids[i];
  const p = v.play(); if (p && p.catch) p.catch(()=>{});
  v.classList.add('on'); cur = i;
}
vids[0].classList.add('on');
vids[0].addEventListener('error', () => { $('hero').style.background = '#1d1411 url(assets/video/hero-royal-poster.jpg) center/cover'; });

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

/* ── Invitation sequence ──
   One camera move. Every moving part is a pure function of time, sampled 60 times a second into one Web Animation per element
   (transform and opacity only), so it runs off the main thread and nothing can drift out of step.
   The card is .hero itself, scaled down into the envelope, so there is no swap when it fills the screen. */
const OPEN = 3.75;                                   // seconds, click to landed
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a)*t;
const io = (a, b, t) => (1 - Math.cos(Math.PI*clamp((t - a)/(b - a))))/2;                  // sine in-out between a and b seconds
const bez = (x1, y1, x2, y2) => x => { if (x <= 0 || x >= 1) return clamp(x); let l = 0, h = 1, u = x;
  for (let i = 0; i < 24; i++){ 3*u*(1-u)**2*x1 + 3*u*u*(1-u)*x2 + u**3 < x ? l = u : h = u; u = (l + h)/2; } return 3*u*(1-u)**2*y1 + 3*u*u*(1-u)*y2 + u**3; };
const settle = bez(.45, 0, .15, 1), soft = (a, b, t) => settle(clamp((t - a)/(b - a)));    // same, with a longer tail
const sin = d => Math.sin(d*Math.PI/180), px = v => v.toFixed(2) + 'px';
const envB = $('envB'), envF = $('envF'), film = $('film'), hint = $('hint');
let W, H, ew, opening = false, autoT, anims = [], run = 0, flapA = 0, flapT = 0;

/* flap angle (0 closed, 180 open) drives both faces, their shading and the shadow the flap throws */
const fold = a => `perspective(2300px) rotateX(${a.toFixed(3)}deg)`;
const flapTracks = A => [
  [$('flapOut'), t => ({transform:fold(A(t))})],
  [$('flapIn'), t => ({transform:fold(A(t) - 180)})],
  [$('flapOut').firstElementChild, t => ({opacity:.34*sin(Math.min(A(t), 90))})],
  [$('flapIn').firstElementChild, t => ({opacity:.5*sin(Math.max(A(t), 90))})],
  [$('flapCast'), t => { const a = Math.min(A(t), 90); return {transform:`translateY(${px(5 + sin(a)*26)}) scaleY(${(1 - .55*(1 - Math.cos(a*Math.PI/180))).toFixed(4)})`, opacity:.34*(1 - sin(a))**.8}; }]
];

/* the camera. Units are envelope widths; y = 0 is the envelope's top edge */
function cam(t){
  const CW = .91, CH = .60, mid = .05 + CH/2;                                   // the card inside the envelope
  const K = Math.sqrt(W/CW/ew * H/CH/ew);                                       // zoom at which the card is the screen
  const lift = Math.max(.74, mid + H/2/(K*ew) + .06);                           // far enough that the envelope leaves the frame
  const up = soft(.72, 3.35, t), z = io(1.02, 3.7, t), u = Math.exp(Math.log(K)*z)*ew;
  const y = mix(mix(.35 + H*.045/ew, .13, io(.05, 1.25, t)), mid - lift, soft(.95, 3.7, t));
  const w = mix(CW, W/(K*ew), z)*u, h = mix(CH, H/(K*ew), z)*u;
  return {env:`translate(${px(W/2 - u/2)},${px(H/2 - y*u)}) scale(${(u/900).toFixed(5)})`, x:W/2 - w/2, y:H/2 + (mid - lift*up - y)*u - h/2, sx:w/W, sy:h/H};
}
function place(){                                    // the still frame before opening
  W = hero.offsetWidth; H = hero.offsetHeight; ew = Math.min(580, W*.82, H*.69);
  envB.style.transform = envF.style.transform = cam(0).env;
  hint.style.top = px(H*.455 + ew*.35 + Math.min(44, H*.05));
  flapTracks(() => flapA).forEach(([el, f]) => Object.assign(el.style, f(0)));
}
function arrive(){
  place(); intro.classList.add('ready');
  if (reduce) return;
  [[envB, 46, 0], [envF, 46, 0], [hint, 10, 500]].forEach(([el, y, delay]) =>
    el.animate([{opacity:0, translate:`0 ${y}px`}, {opacity:1, translate:'0 0'}], {duration:1500, delay, easing:'cubic-bezier(.16,.84,.3,1)', fill:'backwards'}));
}
function enter(){
  run++; clearTimeout(autoT); opening = true;
  intro.classList.add('gone');
  document.body.classList.add('entered'); document.body.classList.remove('opening');
  anims.forEach(a => a.cancel()); anims = [];
  document.documentElement.style.overflow = '';
  onScroll();
  if (page !== 'home') vids[0].pause();
}
async function open(){
  if (opening) return; opening = true;
  clearTimeout(autoT);
  if (!intro.classList.contains('ready')) arrive();
  intro.getAnimations({subtree:true}).forEach(a => { if (!(a instanceof CSSTransition)) a.finish(); });
  playClip(0); place();
  const id = ++run;
  if (reduce){
    anims = [...intro.children].map(el => el.animate([{opacity:getComputedStyle(el).opacity}, {opacity:0}], {duration:300, fill:'forwards'}));
    await wait(300); if (id === run) enter(); return;
  }
  const a0 = flapA, N = Math.round(OPEN*60), fade = t => ({opacity:1 - io(0, .4, t)});
  const tracks = [
    ...flapTracks(t => mix(a0, 180, io(0, 1.4, t))),
    [hint, fade], [$('skip'), fade],
    [envB, t => ({transform:cam(t).env})],
    [envF, t => ({transform:cam(t).env})],
    [hero, t => { const c = cam(t); return {transform:`translate(${px(c.x)},${px(c.y)}) scale(${c.sx.toFixed(5)},${c.sy.toFixed(5)})`}; }],
    [film, t => { const c = cam(t), m = Math.max(c.sx, c.sy); return {transform:`scale(${(m/c.sx).toFixed(5)},${(m/c.sy).toFixed(5)})`}; }]   // undoes the card's squash, so the film only crops
  ];
  anims = tracks.map(([el, f]) => el.animate(Array.from({length:N + 1}, (_, i) => ({offset:i/N, ...f(i/N*OPEN)})), {duration:OPEN*1000, fill:'both'}));
  document.body.classList.add('opening');
  try { await Promise.all(anims.map(a => a.finished)); } catch { return; }       // cancelled by Skip or a resize
  if (id !== run) return;
  if (page !== 'home'){                              // arrived on a deep link: the film gives way to that page
    intro.classList.add('gone');
    const f = hero.animate([{opacity:1}, {opacity:0}], {duration:450, easing:'ease-out', fill:'forwards'}); anims.push(f);
    try { await f.finished; } catch { return; }
    if (id !== run) return;
  }
  enter();
}
function resetIntro(){
  run++; anims.forEach(a => a.cancel()); anims = [];
  intro.className = 'intro'; opening = false; flapA = flapT = 0;
  document.documentElement.style.overflow = 'hidden';
  runSlides(false); showSlide(0);
  document.body.classList.remove('entered', 'opening');
  location.hash = '#home'; scrollTo(0,0);
  arrive(); $('introOpen').focus({preventScroll:true});
  clearTimeout(autoT); autoT = setTimeout(open, 9000);
}
/* the flap lifts a little under the mouse */
let lifting = 0;
function liftFlap(){
  lifting = 0; if (opening) return;
  flapA += (flapT - flapA)*.09; if (Math.abs(flapT - flapA) < .02) flapA = flapT;
  flapTracks(() => flapA).forEach(([el, f]) => Object.assign(el.style, f(0)));
  if (flapA !== flapT) lifting = requestAnimationFrame(liftFlap);
}
const btn = $('introOpen');
const aim = a => { if (reduce || a === flapT) return; flapT = a; if (!lifting) lifting = requestAnimationFrame(liftFlap); };
btn.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(Math.abs(e.clientX - W/2) < ew/2 && Math.abs(e.clientY - H*.455) < ew*.35 ? 13 : 0); });
btn.addEventListener('pointerleave', () => aim(0));
btn.addEventListener('pointerdown', () => intro.classList.add('press'));
addEventListener('pointerup', () => intro.classList.remove('press'));
btn.addEventListener('click', open);
$('skip').addEventListener('click', () => { playClip(0); enter(); });
addEventListener('keydown', e => { if (!intro.classList.contains('gone') && e.target !== $('skip') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } });
addEventListener('resize', () => { if (intro.classList.contains('gone')) return; if (opening) { if (Math.abs(document.documentElement.clientWidth - W) > 1) enter(); } else place(); });
$('replay').addEventListener('click', resetIntro);

document.documentElement.style.overflow = 'hidden'; autoT = setTimeout(open, 9000);
/* wait for the artwork (2.5 s at most), so the envelope never pops in piece by piece */
Promise.race([wait(2500), Promise.all(['table','back','pocket','flap','liner','seal'].map(n => { const i = new Image(); i.src = `assets/intro/${n}.webp`; return i.decode().catch(() => {}); }))])
  .then(() => { if (!opening && !intro.classList.contains('ready')) arrive(); });

/* ── Header: clear over the film, solid on paper ── */
const views = ['home','about','services','destinations','royal','coast','ghats','quiz','process','work','gallery','investment','enquire','faq','terms'];
const moved = {experiences:'services', portfolio:'work', meaning:'services'};   // old links (Meaning page removed 8 Dec 2026)
const anchors = {standard:'services', serve:'about', form:'enquire'};   // section → its page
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
  const navPage = {royal:'destinations', coast:'destinations', ghats:'destinations', quiz:'destinations'}[page] || page;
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

/* ── Gallery: [ratio, caption, src, alt]. src is the path without extension: src.jpg (1600px) and src-m.jpg (800px).
   The home strip and the Gallery page both show all 14, in this order. ── */
const G = [
  ['tall','Under falling petals','assets/gallery/g01','A bride in red walks through a shower of petals'],
  ['wide','A poolside evening','assets/gallery/g02','Sparklers and drifting smoke along a pool, mirrored in the water at night'],
  ['tall','Pheras by the sacred fire','assets/gallery/g03','The couple seated at the sacred fire during the pheras'],
  ['tall','Jasmine and colour','assets/gallery/g05','A woman in pink and yellow holds strands of white flowers at night'],
  ['wide','Vows beneath a chandelier canopy','assets/gallery/g06','The couple face each other beneath a canopy of crystal strands and red flowers'],
  ['wide','A ceiling of white flowers','assets/gallery/g07','Strands of white flowers hung across an open courtyard'],
  ['tall','The bride’s entrance','assets/gallery/g08','A bride smiles as she walks beneath a canopy of flowers held above her'],
  ['wide','Under the sparklers','assets/gallery/g09','Bride and groom raise their joined hands beneath falling sparks'],
  ['tall','A table laid in gold','assets/gallery/g10','A long marble table with a runner of flowers beneath gold arches'],
  ['wide','Mehendi, side by side','assets/gallery/g11','A woman applies mehendi to a man’s hand, both smiling'],
  ['wide','A swing of flowers','assets/gallery/g12','A woman seated on a swing framed by an arch of flowers at night'],
  ['wide','A green arcade','assets/gallery/g13','A path beneath arches of leaves and hanging white flowers'],
  ['wide','Mehendi night','assets/gallery/g14','A woman in pink on a flower-lit stage, wrapped in haze']
];
const esc = t => String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
const tileHTML = ([ratio, cap, src, alt], i) =>
  `<button type="button" class="tile ${ratio} has-img" data-i="${i}" data-cap="${esc(cap)}" data-src="${src}.jpg" data-alt="${esc(alt)}" aria-label="${esc(cap)}. Open in viewer">`
  + `<img src="${src}-m.jpg" srcset="${src}-m.jpg 800w, ${src}.jpg 1600w" sizes="(max-width:640px) 50vw, 25vw" alt="${esc(alt)}" loading="lazy" decoding="async"></button>`;
$('homeGallery').innerHTML = $('galleryGrid').innerHTML = G.map(tileHTML).join('');
/* Strips: arrows scroll the strip that follows them by most of its width; swipe and trackpad scroll natively */
document.querySelectorAll('.strip-nav').forEach(n => {
  const s = n.closest('section').querySelector('.strip');
  n.querySelector('.prev').addEventListener('click', () => s.scrollBy({left: -s.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth'}));
  n.querySelector('.next').addEventListener('click', () => s.scrollBy({left: s.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth'}));
});

/* ── Viewer: any tile inside [data-gallery] ── */
const lb = $('lb'); let lbSet = [], lbI = 0, lbFrom = null;
function showLb(){
  const t = lbSet[lbI];
  $('lbStage').innerHTML = `<img src="${t.dataset.src}" alt="${t.dataset.alt}">`;
  $('lbCap').textContent = t.dataset.cap; $('lbCount').textContent = `${lbI + 1} / ${lbSet.length}`;
}
function openLb(tile){
  lbFrom = tile; lbSet = [...tile.closest('[data-gallery]').querySelectorAll('.tile')]; lbI = lbSet.indexOf(tile);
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
