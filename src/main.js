/* Race to Reaction. The page around the 3D stage: pick what to drive, look round it, then five red lights and one green,
   or a full race on Spa or Austin. */
import '@fontsource-variable/host-grotesk'; import './base.css'; import './stage.css'; import './game.css';
import gsap from 'gsap'; import { SHOWROOMS } from './showrooms.js'; import { createRace, secs } from './race.js'; import { jelly } from './jelly.js'; import { OUTLINE } from './grandprix/outline.js';

const CARS = [['f1', 'F1', 'in the F1 car'], ['wec', 'WEC', 'in the Le Mans car'], ['gp', 'MotoGP', 'on the MotoGP bike']];
const CREDITS = [
  ['2026 Formula 1 Car', 'https://sketchfab.com/3d-models/2026-formula-1-car-900b2d93db1b4fd7bfce436067e25287', 'Abu Saif', 'repainted, with new wheels, tyres and lights'],
  ['Ferrari 499p', 'https://sketchfab.com/3d-models/ferrari-499p-wwwvecarzcom-f87c672819f34a759ee171733284c53c', 'vecarz, credit MattDoesBlender', 'made lighter for the web, livery unchanged'],
  ['motorcycle helmet', 'https://sketchfab.com/3d-models/motorcycle-helmet-89e54fa7d81d484482e22bbe5bd1e772', 'zybau', 'repainted'],
  ['Alpinestars Boot', 'https://sketchfab.com/3d-models/alpinestars-boot-d8f84f7401c04be3a8a88abb7b48add1', 'daniel', 'bent to the foot peg and repainted'],
];
const TRACKS = [['spa', 'Spa', 'Belgium, 7.0 km'], ['cota', 'Austin', 'Texas, 5.5 km']];
const cc = '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>', touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* a friend's time comes in the link: ?beat=243&car=gp */
const q = new URLSearchParams(location.search), beat = Math.min(5000, Math.max(0, Math.round(+q.get('beat')) || 0));

document.getElementById('app').innerHTML = `<div class="garage">
  <canvas aria-label="A 3D race car. Drag to turn it."></canvas>
  <header class="g-top"><nav class="g-cars" aria-label="What to drive">${CARS.map(([, n], i) => `<button data-car="${i}">${n}</button>`).join('')}</nav><nav class="g-rooms" aria-label="Places">${SHOWROOMS.map((n, i) => `<button data-room="${i}">${n}</button>`).join('')}</nav></header>
  <a class="g-code" href="https://github.com/PanicMako/race-start-reaction-time" target="_blank" rel="noopener">Code</a>
  <div class="g-bar">
    <div class="g-say"><h1></h1><p></p><button class="g-who" type="button" popovertarget="g-cred">Credits</button></div>
    <div class="g-side"><p class="g-tip" aria-hidden="true">Drag to turn it</p><button class="g-go"><span class="g-lamps" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b>Start</b></button><button class="g-lap">Race a full lap</button></div>
  </div>
  <section class="g-setup" aria-label="Set up your race" hidden>
    <div class="s-where" role="radiogroup" aria-label="Track">${TRACKS.map(([id, n, w], i) => { const o = OUTLINE[id]; return `<button role="radio" aria-checked="${!i}" data-place="${id}"><svg viewBox="-14 -14 ${o.w + 28} ${o.h + 28}" aria-hidden="true"><path class="a" d="${o.d}" pathLength="100"/><path class="b" d="${o.d}" pathLength="100"/></svg><b>${n}</b><span>${w}</span></button>`; }).join('')}</div>
    <div class="s-laps"><h3>How many laps?</h3><div>${[1, 2, 3].map((n) => `<button data-laps="${n}" aria-label="Race ${n} lap${n > 1 ? 's' : ''}">${n}</button>`).join('')}</div></div>
  </section>
  <section class="g-race" aria-label="The race start" hidden></section>
  <button class="g-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>Back</button>
  <div class="g-cred" id="g-cred" popover><h2>The 3D models</h2><ul>${CREDITS.map(([t, h, who, ch]) => `<li><a href="${h}" target="_blank" rel="noopener">${t}</a> by ${who}, ${cc}, ${ch}.</li>`).join('')}</ul><p>The bike and its rider were modelled from scratch, by eye from photos and from <a href="https://sketchfab.com/3d-models/ducati-gp23-f1cd771c3026468fa7b68e08ab4cd5a8" target="_blank" rel="noopener">FG's Ducati GP23</a>.</p><h2>The two tracks</h2><p>Built from real photographs taken from the air and laser-measured heights. Spa photos: <a href="https://geodata.wallonie.be/id/0757bc5d-d918-47f4-8e70-8600c9286be5" target="_blank" rel="noopener">Service public de Wallonie, Orthophotos 2026 Printemps</a>, ${cc}, cropped and recoloured, with heights from the same service. Austin photos: Texas Geographic Information Office and U.S. Geological Survey, both free to use, with heights from the U.S. Geological Survey. Track maps © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Trees: <a href="https://polyhaven.com/models" target="_blank" rel="noopener">Poly Haven</a>, free to use.</p><p>A fan project by Pala Rushil. It isn't connected to any team, rider, sponsor or championship.</p></div>
</div>`;

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], box = $('.garage'), cv = $('canvas');
let st = null, at = Math.max(0, CARS.findIndex((c) => c[0] === q.get('car'))), room = 0, spun = false, busy = true, race = null, gp = null, mode = '', where = 'spa'; const queue = [];
const how = touch ? 'Hold Revs through five red lights. The moment they turn green, tap Gear.' : 'Hold W through five red lights. The moment they turn green, hit Space.';
const best = () => { try { return +localStorage.getItem('reaction-best') || 0; } catch { return 0; } };
const words = () => { const b = best(); $('.g-say p').textContent = beat ? `A friend set that time. ${how}` : `${how}${b ? ` Your best is ${secs(b)}.` : ''}`; };
{ const h = $('h1'), t = beat ? `Can you beat ${(beat / 1000).toFixed(3)}?` : 'How quick are you?'; h.innerHTML = t.split(' ').map((w) => `<span><i>${w}</i></span>`).join(' '); words(); if (!calm) { gsap.from(h.querySelectorAll('i'), { yPercent: 112, duration: 1, ease: 'expo.out', stagger: .06, delay: .15, onComplete: () => { h.querySelectorAll('span').forEach((s) => { s.style.overflow = 'visible'; }); jelly([h], { calm }); } }); gsap.from('.g-say p', { y: 24, opacity: 0, duration: .9, ease: 'expo.out', delay: .4 }); } }
const pick = (k, i) => $$(`[data-${k}]`).forEach((b) => (+b.dataset[k] === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))), mark = () => { pick('car', at); pick('room', room); }, tips = () => $('.g-tip').classList.toggle('on', !spun && !busy && !race?.on && !mode);
/* one move at a time, in the order they were asked for */
const run = async (f) => { queue.push(f); if (busy || !st) return; busy = true; tips(); while (queue.length) await queue.shift()(); busy = false; tips(); };
const car = (i) => { if (i === at) return; at = i; mark(); return run(() => st.car(CARS[i][0])); }, showroom = (i) => { if (i === room || !st) return; room = i; mark(); return st.world(i); };
const go = () => { if (!st || !race || race.on || mode) return; spun = true; tips(); run(async () => { box.classList.add('racing'); race.open(); $('.g-back').focus({ preventScroll: true }); }); };
/* a full race: pick the track, then 1, 2 or 3 laps */
const show = (m) => { mode = m; $('.g-setup').hidden = m !== 'setup'; box.dataset.mode = m; box.classList.toggle('racing', !!m); if (m === 'setup') $(`[data-place=${where}]`).focus({ preventScroll: true }); };
const early = () => import('./grandprix/play.js').then((m) => mode === 'setup' && m.fetchRace(st, where)).catch(() => {});
const lap = () => { if (!st || race?.on || mode) return; spun = true; tips(); run(async () => { show('setup'); early(); }); };
const place = (id) => { where = id; $$('[data-place]').forEach((b) => b.setAttribute('aria-checked', b.dataset.place === id)); if (mode === 'setup') early(); };
const home = async () => { if (mode === 'gp') arm(); gp = null; show(''); $('.g-race').hidden = true; await st.show(room); tips(); $('.g-lap').focus({ preventScroll: true }); };
const play = async (laps) => { if (mode !== 'setup') return; show('gp'); try { const { createGrandPrix } = await import('./grandprix/play.js'); if (mode !== 'gp' || gp) return; const r = $('.g-race'); race.destroy(); r.hidden = false; r.tabIndex = -1; r.focus({ preventScroll: true }); gp = createGrandPrix({ st, box, panel: r, place: where, laps, calm, onLeave: home, onSetup: async () => { gp = null; arm(); r.hidden = true; show('wait'); await st.show(room); show('setup'); } }); await gp.open(); } catch (e) { console.error(e); gp?.close(); home(); } };
const share = async (ms, b) => { const url = `${location.origin}/?beat=${ms}&car=${CARS[at][0]}`, text = `${secs(ms)} off the line ${CARS[at][2]}. Can you beat it?`; try { if (touch && navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Challenge a friend'; }, 1800); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link', url); } };

/* ---- pointers: drag to turn, two fingers or the wheel to get closer. In the race, press and hold anywhere to go ---- */
const P = new Map(); let gap = 0; const inside = () => st.view === 2, nearer = (k) => { if (st && !inside()) st.S.reach = Math.min(1.12, Math.max(.58, st.S.reach * k)); };
cv.addEventListener('pointerdown', (e) => { if (e.button || !st || gp || mode) return; cv.setPointerCapture(e.pointerId); race?.down(e); P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); gap = 0; st.S.drag = true; st.S.vaz = 0; box.classList.add('held'); });
cv.addEventListener('pointermove', (e) => { if (!st || gp) return; const r = cv.getBoundingClientRect(), S = st.S; if (e.pointerType === 'mouse') { S.tx = (e.clientX / r.width - .5) * 2; S.ty = -(e.clientY / r.height - .5) * 2; } const p = P.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(4, e.timeStamp - p.t); p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; if (P.size > 1) { const [a, b] = [...P.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) nearer(gap / g); gap = g; return; }
  const k = Math.PI * 1.55 / Math.max(320, Math.min(r.width, 1100)); p.v = Math.max(-.11, Math.min(.11, (p.v || 0) * .6 + dx * k * 16.7 / dt * .4)); if (!spun && Math.abs(dx) > 2) { spun = true; tips(); }
  if (!inside()) { S.az -= dx * k; S.vaz = -p.v; S.el = Math.min(.66, Math.max(-.03, S.el + dy * .0042)); } else { S.lx = Math.min(1.9, Math.max(-1.9, S.lx + dx * .0042)); S.ly = Math.min(.5, Math.max(-.6, S.ly + dy * .003)); } });
const up = (e) => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); gap = 0; race?.up(e, P.size); if (P.size) return; if (e.timeStamp - p.t > 90) st.S.vaz = 0; st.S.drag = false; box.classList.remove('held'); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (e.target.closest?.('.g-cred')) return; e.preventDefault(); nearer(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0016)); }, { passive: false });
const plain = () => !/BUTTON|^A$/.test(document.activeElement.tagName) || document.activeElement.matches('.g-back,.g-go');
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || $('#g-cred').matches(':popover-open') || gp) return; if (e.key === 'Escape' && mode) return home(); if (mode) { const n = +e.key; if (mode === 'setup' && n >= 1 && n <= 3) play(n); if (mode === 'setup' && /^Arrow/.test(e.key) && document.activeElement.dataset.place) { e.preventDefault(); place(where === 'spa' ? 'cota' : 'spa'); $(`[data-place=${where}]`).focus(); } return; } if (e.key === 'Escape' && race?.on) return race.leave();
  if (race?.on && (/KeyW|ArrowUp|KeyM/.test(e.code) || (plain() && !(e.key === 'Enter' && document.activeElement.matches('.g-back')))) && race.key(e, true)) { e.preventDefault(); return; }
  if ((e.key === ' ' || (e.key === 'Enter' && !document.activeElement.matches('.g-back'))) && plain()) { e.preventDefault(); if (!race?.on && !e.repeat) go(); return; } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && st) { e.preventDefault(); spun = true; tips(); const S = st.S; gsap.to(S, { ...(inside() ? { lx: S.lx + d * .5 } : { az: S.az - d * .5, idle: -3 }), duration: calm ? 0 : .5, ease: 'power2.out', overwrite: 'auto' }); } });
addEventListener('keyup', (e) => { if (!race?.on) return; race.key(e, false); if (e.key === ' ' && plain()) e.preventDefault(); }); addEventListener('blur', () => race?.blur());
document.addEventListener('click', (e) => { const f = (k) => e.target.closest(`[data-${k}]`)?.dataset[k], a = f('car'), b = f('room'); if (a) car(+a); if (b) showroom(+b); if (e.target.closest('.g-go')) go(); if (e.target.closest('.g-lap')) lap(); const w = f('place'), l = f('laps'); if (w) place(w); if (l) play(+l); if (e.target.closest('.g-back')) { if (gp) gp.leave(); else if (mode) home(); else race?.leave(); } });

/* the reaction game owns the race panel until a full race borrows it */
function arm() { race?.destroy(); race = createRace({ panel: $('.g-race'), box, st, calm, beat, share, after: async () => { box.classList.remove('racing'); words(); await st.show(room); tips(); $('.g-go').focus({ preventScroll: true }); } }); }
mark(); const nap = (ms) => new Promise((r) => { setTimeout(r, queue.length || room ? 0 : ms); });
try { const { createStage } = await import('./stage.js'), lite = Math.min(innerWidth, innerHeight) < 600 || touch, first = CARS[at][0]; st = createStage(cv, { lite, calm }); st.size(cv.clientWidth, cv.clientHeight); new ResizeObserver(() => st.size(cv.clientWidth, cv.clientHeight)).observe(cv); st.start(); box.classList.add('live');
  arm(); if (import.meta.env.DEV || location.hostname === 'localhost') window.__g = { st, get race() { return race; }, car, go, lap, play, place, get gp() { return gp; }, get mode() { return mode; }, get busy() { return busy; } };
  /* five red lights while the car loads, then lights out and it drives in from the back */
  st.light(true, 1.2); if (first === 'gp') st.S.near = .32; const ready = st.bring(first); if (!calm) { for (let i = 1; i <= 5; i++) { await nap(i === 1 ? 350 : 300); st.S.lights = i; } await ready; await nap(650); st.S.lights = 0; } await st.first(first);
  busy = false; tips(); if (queue.length) run(async () => {}); let next = Promise.resolve(); for (const c of CARS) if (c[0] !== first) next = next.then(() => st.bring(c[0])); next.then(() => st.tune()).catch(() => {}); } catch (e) { console.error(e); box.classList.add('flat'); $('.g-say p').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; }
