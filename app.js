{
const $ = s => document.querySelector(s), D = window.CATALOG, by = Object.fromEntries(D.map(p => [p.id, p])), root = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lum = h => { const c = [1,3,5].map(i => parseInt(h.slice(i, i+2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
const on = h => lum(h) > .19 ? '#150b12' : '#ffffff';
const css = p => `--bg:${p.c[0]};--ink:${p.c[1]};--ac:${p.c[2]};--on:${on(p.c[2])}`;
const MADE = {claude:'Claude', chatgpt:'ChatGPT', both:'Claude and ChatGPT'}, PIX = new Set(['ember','mossvale','street','cozy','castle','pandemonium']);
const day = (d, o = {day:'numeric', month:'long'}) => new Date(d + 'T12:00').toLocaleDateString('en-GB', o);
const size = m => m >= 1 ? Math.round(m) + ' MB' : Math.round(m * 1000) + ' KB';
let local = {files:[], play:[]};
// What can this visitor actually do with a project right now?
const link = (p, f) => f.url || (local.files.includes(f.id) ? '/dl/' + f.id : p.itchLive ? `https://${ITCH_USER}.itch.io/${p.itch}` : '');
const playUrl = p => p.play && local.play.includes(p.play) ? `/play/${p.play}/` : p.playUrl || '';
const canGet = p => (p.dl || []).some(f => link(p, f)), canPlay = p => !!playUrl(p);
const buttons = p => { const f = (p.dl || []).find(f => link(p, f)); let h = p.film ? `<a class="btn" data-watch="${p.id}" href="#${p.id}">Watch the teaser</a>` : '';
  if (f) h += `<a class="btn ${h ? 'alt' : ''}" data-dl="${f.id}" href="${esc(link(p, f))}">Download for Windows, ${size(f.mb)}</a>`;
  if (canPlay(p)) h += `<a class="btn ${h ? 'alt' : ''}" href="${playUrl(p)}" target="_blank" rel="noopener">Play in the browser</a>`;
  return h + `<a class="btn ${h ? 'alt' : ''}" href="#${p.id}">See more</a>`; };

/* ---------- stage ---------- */
const H = D.filter(p => p.hero), stage = Stage($('#gl')), SHOW = 9000; let at = -1, playing = !calm, clock = 0, last = 0, seen = true, token = 0;
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const still = p => p.clip ? `media/${p.clip}-poster.webp` : `media/${p.img[0]}.webp`, vids = {};
$('#reel').innerHTML = H.map(p => `<button aria-label="${esc(p.name)}" style="background-image:url(media/${p.img[0]}.webp);--ac:${p.c[2]}"><i></i></button>`).join('');
const bars = [...document.querySelectorAll('#reel button')];
// Titles always fill the width: short names stretch wide, long names squeeze narrow.
function fitName(el, max = innerHeight * .27) { const s = el.firstElementChild; s.textContent = s.textContent; fitLine(el, max); const t = s.textContent; if (parseFloat(el.style.fontSize) < 76 && t.includes(' ')) { const cut = [...t.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0]; s.innerHTML = esc(t.slice(0, cut)) + ' <br>' + esc(t.slice(cut + 1)); fitLine(el, max / 2); } }
function fitLine(el, max) { const W = el.parentElement.clientWidth; el.style.fontSize = '100px'; let best = 50;
  for (const w of [150,130,112,96,80,65,50]) { el.style.fontStretch = w + '%'; const s = W / el.scrollWidth * 100 || 1; best = w; if (el.firstElementChild.offsetWidth * Math.min(max, 400) / 100 <= W) break; }
  el.style.fontStretch = best + '%'; el.style.fontSize = Math.min(max, W / el.firstElementChild.offsetWidth * 98) + 'px'; }
function paint(p) { for (const [k, v] of [['--bg', p.c[0]], ['--ink', p.c[1]], ['--ac', p.c[2]], ['--on', on(p.c[2])]]) root.style.setProperty(k, v); $('meta[name=theme-color]').content = p.c[0]; }
async function go(i, user) {
  i = (i + H.length) % H.length; if (i === at) return; const p = H[i], my = ++token; let pic; try { pic = await img(still(p)); } catch { return; } if (my !== token) return;
  const first = at < 0; at = i; clock = 0; paint(p); $('#still').src = pic.src;
  bars.forEach((b, j) => { b.setAttribute('aria-current', j === i); b.firstChild.style.transform = ''; });
  stage?.show(pic, {fx:p.fx, cut:calm, ac:[1,3,5].map(k => parseInt(p.c[2].slice(k, k+2), 16) / 255)});
  const n = $('#heroName'); n.innerHTML = `<span>${esc(p.name)}</span>`; fitName(n); $('#heroLine').textContent = p.line; $('#heroBtns').innerHTML = buttons(p);
  if (!calm) { n.animate([{transform:'scaleX(.35)', opacity:0}, {transform:'scaleX(1.03)', opacity:1, offset:.7}, {transform:'none'}], {duration: first ? 900 : 700, easing:'cubic-bezier(.2,.8,.2,1)'}); }
  Object.values(vids).forEach(v => v.pause());
  if (stage && !calm && p.clip) { const v = vids[p.id] ||= Object.assign(document.createElement('video'), {src:`media/${p.clip}.mp4`, muted:true, loop:true, playsInline:true, preload:'auto'});
    setTimeout(() => { if (at !== i) return; v.currentTime = 1; if (playing) v.play().then(() => at === i ? stage.video(v) : v.pause()).catch(() => {}); }, 1350); }
  img(still(H[(i + 1) % H.length])).catch(() => {});
}
function setPlay(x) { playing = x; $('#pause').classList.toggle('play', !x); $('#pause').setAttribute('aria-label', x ? 'Pause the slideshow' : 'Play the slideshow'); const v = vids[H[at]?.id]; if (v) x ? v.play().then(() => stage.video(v)).catch(() => {}) : v.pause(); }
bars.forEach((b, i) => b.onclick = () => go(i, true)); $('#pause').onclick = () => setPlay(!playing);
$('.stage').addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(at + 1, true); if (e.key === 'ArrowLeft') go(at - 1, true); });
let tx = null; $('.stage').addEventListener('pointerdown', e => tx = e.clientX); addEventListener('pointerup', e => { if (tx !== null && Math.abs(e.clientX - tx) > 60) go(at + (e.clientX < tx ? 1 : -1), true); tx = null; });
if (!calm) $('.stage').addEventListener('pointermove', e => stage?.aim(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));
const active = () => seen && !$('#sheet').open && !document.hidden;
setInterval(() => { const now = performance.now(), dt = Math.min(now - last, 200); last = now; if (!playing || !active() || at < 0) return; clock += dt; bars[at].firstChild.style.transform = `scaleX(${Math.min(clock / SHOW, 1)})`; if (clock > SHOW) go(at + 1); }, 50);
const wake = () => { const a = active(); stage?.run(a); const v = vids[H[at]?.id]; if (v) a && playing ? v.play().catch(() => {}) : v.pause(); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, {threshold:.05}).observe($('.stage')); document.addEventListener('visibilitychange', wake);
addEventListener('resize', () => at >= 0 && fitName($('#heroName')));
addEventListener('scroll', () => $('.top').classList.toggle('solid', scrollY > innerHeight * .7), {passive:true});

/* ---------- library ---------- */
const sheet = $('#sheet');
const morph = fn => document.startViewTransition && !calm ? document.startViewTransition(fn) : (fn(), null);
const pick = {maker:'all', get:'all', q:''};
const seg = (id, o) => { $('#' + id).innerHTML = Object.entries(o).map(([k, v]) => `<button data-k="${k}" aria-pressed="${pick[id] === k}">${v}</button>`).join(''); $('#' + id).onclick = e => { const k = e.target.dataset.k; if (!k) return; pick[id] = k; for (const b of $('#' + id).children) b.setAttribute('aria-pressed', b.dataset.k === k); morph(grid); }; };
seg('maker', {all:'Everything', claude:'Claude', chatgpt:'ChatGPT', both:'Made by both'}); seg('get', {all:'Any stage', play:'Plays in browser', dl:'Has a download'});
$('#q').oninput = e => { pick.q = e.target.value.trim().toLowerCase(); grid(); };
$('#clear').onclick = () => {
  Object.assign(pick, {maker:'all', get:'all', q:''});
  for (const b of document.querySelectorAll('#library [data-k]')) b.setAttribute('aria-pressed', b.dataset.k === 'all');
  $('#q').value = '';
  $('#q').focus({preventScroll:true});
  morph(grid);
};
const art = p => p.img?.length ? `<img src="media/${p.img[0]}.webp" alt="" loading="lazy">${p.clip ? `<video data-src="media/${p.clip}-tile.mp4" muted loop playsinline preload="none"></video>` : ''}` : `<span class="poster" aria-hidden="true">${esc(p.name)}</span>`;
const card = p => `<a class="card ${p.size}" href="#${p.id}" data-id="${p.id}" style="${css(p)};view-transition-name:c-${p.id}"><div class="pic ${PIX.has(p.id) ? 'px' : ''}">${art(p)}<span class="tag">${canPlay(p) ? 'Play now' : canGet(p) ? 'Download' : esc(p.tag || (/^Playable/.test(p.status) ? 'Not out yet' : p.status))}</span></div><div class="info"><h3>${esc(p.name)}</h3><p>${esc(p.line)}</p></div></a>`;
function grid() {
  $('#clear').hidden = !pick.q && pick.maker === 'all' && pick.get === 'all';
  const L = D.filter(p => p.kind !== 'app' && (pick.maker === 'all' || p.by === pick.maker) && (pick.get === 'all' || (pick.get === 'play' ? canPlay(p) : canGet(p))) && (!pick.q || [p.name, p.line, p.tech, ...p.about].join(' ').toLowerCase().includes(pick.q)));
  $('#count').textContent = `${L.length} ${L.length === 1 ? 'game or tool' : 'games, mods and tools'}`; $('#grid').classList.toggle('flat', L.length < D.filter(p => p.kind !== 'app').length); $('#grid').innerHTML = L.map(card).join('') || '<p class="empty">Nothing matches. Clear the search or choose Everything.</p>'; glance(); }
const hov = (e, x) => { const c = e.target.closest?.('.card'); if (!c || c.contains(e.relatedTarget)) return; const v = c.querySelector('video'); if (!v || calm) return; if (x) { v.src ||= v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}); } else { v.classList.remove('on'); v.pause(); } };
$('#grid').addEventListener('mouseover', e => hov(e, 1)); $('#grid').addEventListener('mouseout', e => hov(e, 0));
// No mouse means no hover: on a phone the tile in the middle of the screen moves by itself, one at a time.
const mid = matchMedia('(hover:none)').matches && !calm && !navigator.connection?.saveData ? new IntersectionObserver(L => L.forEach(e => hov({target:e.target}, e.isIntersecting && !sheet.open)), {rootMargin:'-45% 0px -45% 0px'}) : null;
function glance() { if (!mid) return; mid.disconnect(); for (const c of document.querySelectorAll('.card')) mid.observe(c); }
$('#shelf').innerHTML = D.filter(p => p.kind === 'app').map(p => `<a class="app" href="#${p.id}" style="${css(p)}"><img src="icons/${p.icon}.webp" alt="" width="76" height="76" loading="lazy"><div><h3>${esc(p.name)}</h3><p>${esc(p.line)}</p></div></a>`).join('');

/* ---------- updates ---------- */
const U = D.flatMap(p => p.up.map(u => ({...u, p}))).sort((a, b) => b.d.localeCompare(a.d)); let who = '', only = '', shown = 4;
$('#who').innerHTML = '<option value="">every project</option>' + [...D].sort((a, b) => a.name.localeCompare(b.name)).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
function sky() { const L = U.filter(u => !who || u.p.id === who), days = [...new Set(U.map(u => u.d))].sort();
  const top = Math.max(...days.map(d => L.filter(u => u.d === d).reduce((n, u) => n + u.t.length, 0)));
  $('#sky').innerHTML = days.map(d => { const l = L.filter(u => u.d === d), n = l.reduce((n, u) => n + u.t.length, 0); return `<button data-d="${d}" aria-pressed="${only === d}" aria-label="${day(d)}, ${n} changes" title="${day(d)}: ${n} changes">${l.flatMap(u => u.t.map(() => `<i style="flex-basis:${Math.min(16, 290 / top - 2)}px;background:${u.p.c[0]}"></i>`)).join('')}</button>`; }).join('');
  let e = $('.days'); if (!e) { e = document.createElement('div'); e.className = 'days'; e.ariaHidden = 'true'; $('#sky').after(e); } e.innerHTML = days.map(d => `<span>${day(d, {day:'numeric', month:'short'})}</span>`).join(''); }
function log() { const L = U.filter(u => (!who || u.p.id === who) && (!only || u.d === only)), days = [...new Set(L.map(u => u.d))];
  $('#log').innerHTML = days.slice(0, shown).map(d => `<article class="log"><h3>${day(d)}</h3><div>${L.filter(u => u.d === d).map(u => `<div class="note"><a href="#${u.p.id}">${esc(u.p.name)}</a>${u.v ? ` <b>${esc(u.v)}</b>` : ''}<ul>${u.t.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div></article>`).join('') || '<p>No changes on this day for this project.</p>'; $('#more').hidden = days.length <= shown; }
$('#sky').onclick = e => { const b = e.target.closest('button'); if (!b) return; only = only === b.dataset.d ? '' : b.dataset.d; for (const x of $('#sky').children) x.setAttribute('aria-pressed', x.dataset.d === only); log(); };
$('#who').onchange = e => { who = e.target.value; only = ''; shown = 4; sky(); log(); }; $('#more').onclick = () => { shown += 5; log(); };
sky(); log(); $('.scroll').scrollLeft = 9999;

const sectionLinks = [...document.querySelectorAll('.top nav a')];
function highlightSection() {
  const current = sectionLinks.filter(a => $(a.hash).getBoundingClientRect().top <= innerHeight * .35).pop();
  for (const link of sectionLinks) {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
highlightSection();
addEventListener('scroll',highlightSection,{passive:true});
addEventListener('resize',highlightSection);
if (!calm) { const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); [...$('#sky').children].forEach((b, i) => [...b.children].forEach((k, j) => k.animate([{transform:'translateY(-260px)', opacity:0}, {transform:'none', opacity:1}], {duration:420, delay:i * 28 + Math.min(j * 9, 500), easing:'cubic-bezier(.3,0,.6,1)', fill:'backwards'}))); }, {threshold:.4}); io.observe($('#sky')); }

/* ---------- project sheet ---------- */
let from = null, film = null;
const hush = () => sheet.querySelectorAll('video').forEach(v => v.pause());
function fill(p) { sheet.style.cssText = css(p); const media = [...(p.clip ? [{v:p.clip}] : []), ...(p.film ? [{v:p.film.src, sound:1}] : []), ...(p.clips || []).map(v => ({v})), ...(p.img || []).map(i => ({i}))];
  const files = (p.dl || []).map(f => { const u = link(p, f), t = `<span>${u ? 'Download' : 'Download coming to itch.io'}<small>${esc(f.label)}, ${esc(f.ver)}, ${day(f.date)}</small></span><span>${size(f.mb)}</span>`; return u ? `<a class="btn" data-dl="${f.id}" href="${esc(u)}">${t}</a>` : `<div class="btn off">${t}</div>`; }).join('');
  const waits = p.dl?.length && !canGet(p);
  sheet.innerHTML = `<button class="round close" aria-label="Close ${esc(p.name)}"></button><div class="view"></div>${p.cap ? '<p class="cap"></p>' : ''}${media.length > 1 ? `<div class="thumbs">${media.map((m, i) => `<button ${m.sound ? 'class="film" ' : ''}aria-label="${m.sound ? 'Teaser with sound' : 'Picture ' + (i + 1)}" style="background-image:url(media/${m.v ? m.v + '-poster' : m.i}.webp)"></button>`).join('')}</div>` : ''}
  <div class="body"><h2 class="big" id="sheetName">${esc(p.name)}</h2><div><p class="say">${esc(p.line)}</p>${p.about.map(a => `<p>${esc(a)}</p>`).join('')}</div>
  <div><div class="files">${p.film ? `<button class="btn" data-watch="${p.id}"><span>Watch the teaser<small>${p.film.sec} seconds, with sound</small></span></button>` : ''}${canPlay(p) ? `<a class="btn" href="${playUrl(p)}" target="_blank" rel="noopener"><span>Play in the browser<small>Nothing to install</small></span></a>` : ''}${files}</div>${waits ? '<p>The download opens when its itch.io page goes live.</p>' : ''}${!p.dl && !canPlay(p) ? '<p>There is nothing to download yet. New builds appear here first.</p>' : ''}${p.note && canGet(p) ? `<p>${esc(p.note)}</p>` : ''}
  <dl class="facts"><dt>Stage</dt><dd>${esc(p.status)}</dd><dt>Made with</dt><dd>${MADE[p.by]}</dd><dt>Built in</dt><dd>${esc(p.tech)}</dd>${p.credit ? `<dt>Thanks to</dt><dd class="thanks">${esc(p.credit).replace(/https:\/\/[^\s),]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.slice(8).replace(/\/$/, '')}</a>`)}</dd>` : ''}</dl></div>
  <div class="hist"><h3>What changed</h3>${p.up.map(u => `<section><div><b>${day(u.d)}</b>${u.v ? `<br>${esc(u.v)}` : ''}</div><ul>${u.t.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}</div></div>`;
  const view = sheet.querySelector('.view'), th = [...sheet.querySelectorAll('.thumbs button')];
  const set = i => { const m = media[i], cap = sheet.querySelector('.cap'); hush(); if (cap) cap.textContent = p.cap[m.v || m.i] || '\u00a0'; view.innerHTML = !m ? (p.icon ? `<img class="icon" src="icons/${p.icon}.webp" alt="">` : `<span class="poster">${esc(p.name)}</span>`) : m.sound ? `<video src="media/${m.v}.mp4" poster="media/${m.v}-poster.webp" playsinline controls preload="none" aria-label="${esc(p.name)} teaser"></video>` : m.v ? `<video src="media/${m.v}.mp4" poster="media/${m.v}-poster.webp" muted loop playsinline controls ${calm ? '' : 'autoplay'} aria-label="${esc(p.name)} gameplay"></video>` : `<img class="${PIX.has(p.id) ? 'px' : ''}" src="media/${m.i}.webp" alt="${esc(p.name)}, picture ${i + 1}">`; th.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); };
  th.forEach((b, i) => b.onclick = () => set(i)); set(0); film = () => { set(media.findIndex(m => m.sound)); view.scrollIntoView({block:'nearest'}); view.querySelector('video').play().catch(() => {}); }; sheet.querySelector('.close').onclick = shut; sheet.scrollTop = 0; }
function shut() { history.replaceState(null, '', location.pathname + location.search); route(); }
function route() { const p = by[location.hash.slice(1)], c = p && document.querySelector(`.card[data-id="${p.id}"]`);
  if (p) { from = sheet.open ? from : document.activeElement; const vis = c && c.getBoundingClientRect().bottom > 0 && c.getBoundingClientRect().top < innerHeight;
    if (vis && !sheet.open) { const name = c.style.viewTransitionName; morph(() => { c.style.viewTransitionName = 'none'; fill(p); sheet.showModal(); sheet.scrollTop = 0; sheet.style.viewTransitionName = name; })?.finished.finally(() => { sheet.style.viewTransitionName = ''; c.style.viewTransitionName = name; }); }
    else { fill(p); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; } document.querySelectorAll('.card video.on').forEach(v => { v.classList.remove('on'); v.pause(); }); document.title = p.name + ', by Mernhil'; root.style.overflow = 'hidden'; }
  else if (sheet.open) { hush(); morph(() => { sheet.close(); sheet.innerHTML = ''; root.style.overflow = ''; glance(); }); document.title = 'Mernhil games and apps'; from?.focus?.({preventScroll:true}); }
  wake(); }
sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); }); addEventListener('hashchange', route);
// The teaser starts inside the click itself, otherwise phones refuse to play it with sound.
document.addEventListener('click', e => { const w = e.target.closest('[data-watch]'); if (!w) return; e.preventDefault(); if (!sheet.open) { history.pushState(null, '', '#' + w.dataset.watch); route(); } film(); });
let tt; document.addEventListener('click', e => { const a = e.target.closest('[data-dl]'); if (!a) return; const f = D.flatMap(p => p.dl || []).find(f => f.id === a.dataset.dl); const T = $('#toast'); (sheet.open ? sheet : document.body).append(T); T.textContent = a.getAttribute('href').startsWith('/dl/') ? `Download started, ${size(f.mb)}` : 'Opening the download page'; requestAnimationFrame(() => T.classList.add('on')); clearTimeout(tt); tt = setTimeout(() => T.classList.remove('on'), 3500); });

/* ---------- start ---------- */
const n = k => D.filter(k).length; $('#foot').textContent = `${D.length} projects so far: ${n(p => p.by === 'claude')} made with Claude, ${n(p => p.by === 'chatgpt')} with ChatGPT and ${n(p => p.by === 'both')} with both. Latest change on ${day(U[0].d)}.`;
(async () => { if (['localhost', '127.0.0.1'].includes(location.hostname) && location.search !== '?public') try { local = await (await fetch('local.json')).json(); } catch {} if (!D.some(canPlay)) $('#get [data-k=play]').remove(); grid(); setPlay(playing); await Promise.race([document.fonts.load('900 100px Anybody'), new Promise(r => setTimeout(r, 500))]).catch(() => {}); document.fonts.ready.then(() => at >= 0 && fitName($('#heroName'))); go(0); route(); })();
}
