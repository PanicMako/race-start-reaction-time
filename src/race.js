/* One button starts it all: burnout, roll to the grid, five red lights, green, and you drive.
   There is one thing to learn: hold anywhere to go. */
export const secs = (ms) => (ms / 1000).toFixed(3) + ' s';
const level = (ms) => (ms < 200 ? 'Perfect. That\'s F1 level.' : ms < 300 ? 'Great start. F2 level.' : ms < 400 ? 'Good start. F3 level.' : ms < 500 ? 'Not bad for an amateur.' : 'Awake now?');
const touch = matchMedia('(pointer:coarse)').matches;

export const createRace = ({ panel, box, st, calm, beat = 0, after, share }) => {
  let on = false, phase = '', green = 0, run = 0, best = 0, held = 0, since = 0, taught = false, tick = 0, mine = 0; try { best = +localStorage.getItem('reaction-best') || 0; } catch { /* private window */ }
  panel.innerHTML = `<div class="r-lamps" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="r-say" role="status"><h3></h3><p></p></div>
    <p class="r-kmh" aria-hidden="true"><b>0</b> km/h</p>
    <div class="r-do"><button class="r-view">See it from outside</button><button class="r-share">Challenge a friend</button><button class="r-again">Race again</button></div>`;
  const $ = (s) => panel.querySelector(s), S = st.S, nap = (ms) => new Promise((r) => setTimeout(r, ms)), set = (p) => { phase = p; panel.dataset.phase = p; box.dataset.race = p; };
  const lamps = (n, g = false) => { S.lights = n; S.green = g ? 1 : 0; panel.querySelectorAll('.r-lamps i').forEach((e, i) => { e.className = i < n ? (g ? 'green' : 'red') : ''; }); };
  const say = (h, p = '') => { const e = $('.r-say'); e.classList.toggle('off', !h && !p); if (h || p) { $('h3').textContent = h; $('.r-say p').textContent = p; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } };
  const go = (d) => { held = d ? 1 : 0; S.hold = d && phase === 'drive' ? 1 : 0; panel.classList.toggle('held', !!S.hold); };

  /* five reds, a wait nobody can guess, green */
  const lights = async (id) => { const live = () => on && id === run; set('ready'); lamps(0); say('Five red lights.', `When they turn green, ${touch ? 'press' : 'click'} and hold anywhere.`); await nap(1500); if (!live()) return; set('red'); for (let i = 1; i <= 5; i++) { lamps(i); await nap(780); if (!live()) return; } say(''); await nap(500 + Math.random() * 2300); if (!live()) return;
    requestAnimationFrame(() => { if (!live()) return; lamps(5, true); set('green'); say('GO!', 'Hold anywhere.'); requestAnimationFrame((t) => { green = t; }); }); };
  const again = async () => { const id = ++run; go(false); S.park = true; set('ready'); say(''); lamps(0); await st.grid(); names(); if (id === run && on) lights(id); };
  const start = async () => { const id = ++run; set('film'); lamps(0); say('', calm ? '' : `${touch ? 'Tap' : 'Click'} to skip`); await st.film(); names(); if (id === run && on) lights(id); };
  const away = (ms) => { const id = ++run; mine = ms; best = best ? Math.min(best, ms) : ms; try { localStorage.setItem('reaction-best', best); } catch { /* fine */ } set('drive'); S.park = false; S.launch = 1; S.cruise = calm ? 0 : .46; go(true); say(secs(ms), beat ? (ms < beat ? `You beat ${secs(beat)} by ${secs(beat - ms)}.` : ms === beat ? 'A dead heat. Go again.' : `${secs(ms - beat)} too slow to beat ${secs(beat)}.`) : `${level(ms)}${best < ms ? ` Your best is ${secs(best)}.` : ''}`); since = performance.now();
    nap(900).then(() => { if (id === run) lamps(0); }); nap(3400).then(() => { if (id !== run) return; if (taught) say(''); else { say('', 'Hold to go faster. Let go to slow down.'); taught = true; nap(4200).then(() => id === run && say('')); } }); };
  const early = async () => { const id = ++run; lamps(0); set('jump'); say('Too soon!', 'Wait for green. Here come the lights again.'); await nap(1900); if (id === run && on) lights(id); };
  const names = () => { $('.r-view').textContent = st.view === 2 ? 'See it from outside' : 'Get back in'; };

  /* true when the press belonged to the race */
  const down = (e) => { if (!on || e.repeat) return on; if (phase === 'film') { st.skip(); return true; } if (phase === 'red') { early(); return true; } if (phase === 'green') { away(Math.max(1, Math.round(e.timeStamp - (green || e.timeStamp - 1)))); return true; } if (phase === 'drive') go(true); return true; };
  const up = () => { if (on) go(false); };
  const leave = async () => { if (!on) return; run++; on = false; go(false); lamps(0); cancelAnimationFrame(tick); panel.hidden = true; delete box.dataset.race; await after(); };
  const read = () => { tick = requestAnimationFrame(read); const k = String(Math.round(S.v * 331)), e = $('.r-kmh b'); if (e.textContent !== k) e.textContent = k; };
  const click = async (e) => { if (e.target.closest('.r-again')) again(); else if (e.target.closest('.r-share')) share(mine, e.target.closest('.r-share')); else if (e.target.closest('.r-view')) { await st.flip(); names(); } }; panel.addEventListener('click', click);
  return { get on() { return on; }, get phase() { return phase; }, get best() { return best; }, down, up, leave, open: () => { if (on) return; on = true; panel.hidden = false; read(); start(); }, destroy: () => { run++; on = false; cancelAnimationFrame(tick); panel.removeEventListener('click', click); } };
};
