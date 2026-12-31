const $ = id => document.getElementById(id);
const byId = id => MACHINES.find(m => m.id === id);
const num = n => n.toLocaleString('en-IN');
const range = (a, b, f = num) => a === b ? f(a) : `${f(a)}–${f(b)}`;
const sp = n => n.toFixed(2);
const drive = m => m.category === 'geared' ? 'Geared Worm Drive' : 'Gearless MRL PMSM';
const title = m => `${m.series} <b>${m.modelNumber}</b>`;
const kv = rows => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

const grid = rows => `<dl class="grid">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

// Row of toggle buttons. options: [value, label]
function segment(el, options, value, onPick) {
  el.innerHTML = options.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('');
  const mark = v => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  el.onclick = e => { const b = e.target.closest('button'); if (b) { mark(b.dataset.v); onPick(b.dataset.v); } };
  mark(value);
  return mark;
}

/* ---------- Navigation ---------- */
const nav = $('nav');
const setMenu = on => { nav.classList.toggle('on', on); $('menu').setAttribute('aria-expanded', on); };
$('menu').onclick = () => setMenu(!nav.classList.contains('on'));
nav.onclick = e => e.target.closest('a') && setMenu(false);
$('year').textContent = new Date().getFullYear();

/* ---------- Catalog ---------- */
const list = { series: 'all', q: '', app: '' };
let compare = [], quote = [];
const cmpBtn = m => `<button class="btn ghost sm" type="button" data-compare="${m.id}" aria-pressed="${compare.includes(m.id)}">${compare.includes(m.id) ? '✓ Compared' : 'Compare'}</button>`;

function drawCards() {
  const q = list.q.trim().toLowerCase();
  const found = MACHINES.filter(m => (list.series === 'all' || m.category === list.series) && (!list.app || m.applicationClass === list.app) &&
    (!q || `${m.model} ${m.tagline} ${m.powerRangeLabel} ${m.dutyLoadMinKg} ${m.dutyLoadMaxKg} ${m.maxStaticLoadKg}`.toLowerCase().includes(q)));
  $('count').textContent = `Showing ${found.length} of ${MACHINES.length} traction machines`;
  $('cards').innerHTML = found.map(m => `<article class="card"><div class="face">
    <p class="split"><b>${drive(m)}</b><span>${m.applicationClass}</span></p><h3>${title(m)}</h3><p class="tag">${m.tagline}</p>
    <button class="open" type="button" data-open="${m.id}" aria-label="Open ${m.model} specifications"><img src="${m.imageUrl}" width="560" height="460" alt="" loading="lazy"></button>
    ${grid([['Duty Load', range(m.dutyLoadMinKg, m.dutyLoadMaxKg) + ' kg'], ['Max Static Load', num(m.maxStaticLoadKg) + ' kg'], ['Power Range', m.powerRangeLabel], ['Speed / Weight', `${sp(m.speedMaxMs)} m/s · ${m.weightKg} kg`]])}</div>
    <div class="acts"><button class="btn dark sm" type="button" data-open="${m.id}">Specs &amp; CAD</button>${cmpBtn(m)}<button class="text red" type="button" data-quote="${m.id}">Quote</button></div></article>`).join('') ||
    `<div class="none" style="grid-column:1/-1">No machine matches those filters.<br><button class="btn" type="button" id="clearFilters">Show all machines</button></div>`;
}
const markSeries = segment($('series'), [['all', 'All Models (18)'], ['geared', 'Geared · KING (6)'], ['gearless', 'Gearless · PRINCE (12)']], 'all', v => { list.series = v; drawCards(); });
$('find').oninput = e => { list.q = e.target.value; drawCards(); };
$('app').onchange = e => { list.app = e.target.value; drawCards(); };

/* ---------- Spec sheet and comparison ---------- */
const sheet = $('sheet');
const show = html => { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
const bar = h => `<div class="bar2"><h2>${h}</h2><button class="text" type="button" data-close>Close</button></div>`;

function openSpec(m) {
  const geared = m.category === 'geared';
  show(`${bar(title(m))}<div class="body">
  <div class="intro"><img src="${m.imageUrl}" width="560" height="460" alt="${m.model}"><div><p>${m.tagline}.</p>${kv([
    ['Max static load', num(m.maxStaticLoadKg) + ' kg'], ['Power', m.powerRangeLabel], ['Supply', m.voltage], ['Brake', m.brakeVoltage],
    ['Sheave', m.sheaveOptionsMm.join(' / ') + ' mm'], ['Lubrication', m.oilCapacityLtr ? m.oilCapacityLtr + ' L gear oil' : 'Oil-free'],
    ['Weight', m.weightKg + ' kg'], ['Size (mm)', m.dimensionsMm]])}</div></div>
  <div class="row"><button class="btn" type="button" data-quote="${m.id}">Request a quote</button>${cmpBtn(m)}<button class="text" type="button" data-export="${m.id}">Save spec as text</button></div>
  <section><h3>Rated configurations</h3><div class="scroll" tabindex="0"><table><thead><tr><th>Load</th><th>Roping</th><th>Speed</th><th>Travel</th>${geared ? '<th>Ratio</th>' : ''}<th>Sheave</th><th>Ropes</th><th>Power</th><th>Current</th><th>Duty</th><th>IP</th></tr></thead><tbody>${
    m.configs.map(c => `<tr><td>${num(c.loadKg)} kg (${c.persons}P)</td><td>${c.roping}</td><td>${sp(c.speedMs)} m/s</td><td>${c.maxTravelM} m</td>${geared ? `<td>${c.ratio || '–'}</td>` : ''}<td>${c.sheaveMm} mm</td><td>${c.ropeSpec} × ${c.grooves}</td><td>${c.powerKw} kW</td><td>${c.amp ? c.amp + ' A' : '–'}</td><td>${c.rating}</td><td>${c.ipClass}</td></tr>`).join('')}</tbody></table></div></section>
  <section><h3>Dimensional drawing (mm)</h3><a href="${m.cadUrl}" target="_blank" rel="noopener"><img class="cad" src="${m.cadUrl}" alt="${m.model} orthographic drawing, ${m.dimensionsMm} mm. Opens full size."></a><p class="note">From page ${m.pdfPage} of the KAYNOXX catalog.</p></section></div>`);
}

function openCompare() {
  const ms = compare.map(byId);
  if (!ms.length) return sheet.close();
  const rows = [['Drive', drive], ['For', m => m.applicationClass], ['Duty load', m => range(m.dutyLoadMinKg, m.dutyLoadMaxKg) + ' kg'], ['Static load', m => num(m.maxStaticLoadKg) + ' kg'],
    ['Power', m => m.powerRangeLabel], ['Speed', m => range(m.speedMinMs, m.speedMaxMs, sp) + ' m/s'], ['Max travel', m => m.maxTravelM + ' m'], ['Sheave', m => m.sheaveOptionsMm.join(' / ') + ' mm'],
    ['Brake', m => m.brakeVoltage], ['Gear oil', m => m.oilCapacityLtr ? m.oilCapacityLtr + ' L' : 'None'], ['Weight', m => m.weightKg + ' kg'], ['Size (mm)', m => m.dimensionsMm]];
  show(`${bar('Compare machines')}<div class="body"><div class="scroll" tabindex="0"><table class="cmp"><thead><tr><td></td>${ms.map(m => `<th><img src="${m.imageUrl}" alt=""><h3>${m.model}</h3><button class="text" type="button" data-drop="${m.id}">Remove</button></th>`).join('')}</tr></thead><tbody>${
    rows.map(([k, f]) => `<tr><th>${k}</th>${ms.map(m => `<td>${f(m)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div><button class="btn" type="button" data-quote="${compare.join()}">Request a quote for ${ms.length === 1 ? 'this machine' : `all ${ms.length}`}</button></div></div>`);
}

function setCompare(ids) {
  compare = ids;
  $('tray').hidden = !ids.length;
  $('trayText').textContent = ids.map(i => byId(i).model).join(', ');
  document.querySelectorAll('[data-compare]').forEach(b => { b.outerHTML = cmpBtn(byId(b.dataset.compare)); });
}
$('openCompare').onclick = openCompare;
$('clearCompare').onclick = () => setCompare([]);

function exportSpec(m) {
  const text = [`KARMA ENTERPRISES, KAYNOXX ${m.model}`, m.tagline, '', `Duty load: ${range(m.dutyLoadMinKg, m.dutyLoadMaxKg)} kg`, `Max static load: ${num(m.maxStaticLoadKg)} kg`, `Power: ${m.powerRangeLabel}`,
    `Supply: ${m.voltage}`, `Brake: ${m.brakeVoltage}`, `Weight: ${m.weightKg} kg`, `Size: ${m.dimensionsMm} mm`, '', 'Rated configurations:',
    ...m.configs.map(c => `- ${c.loadKg} kg, ${c.roping}, ${sp(c.speedMs)} m/s, ${c.maxTravelM} m travel, ${c.sheaveMm} mm sheave, ${c.powerKw} kW`), '', '+91 99255 77565 / kaynoxx-karma@gmail.com'].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = `KAYNOXX-${m.id}.txt`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (e.target === sheet || (b && 'close' in b.dataset)) return sheet.close();
  if (!b) return;
  const d = b.dataset;
  if (d.open) openSpec(byId(d.open));
  else if (d.compare) {
    const id = d.compare, on = compare.includes(id);
    if (!on && compare.length === 3) { $('trayText').textContent = 'Three is the most you can compare. Remove one first.'; return; }
    const host = b.parentElement;
    setCompare(on ? compare.filter(x => x !== id) : [...compare, id]);
    host.querySelector(`[data-compare="${id}"]`)?.focus();
  } else if (d.drop) { setCompare(compare.filter(x => x !== d.drop)); openCompare(); }
  else if (d.export) exportSpec(byId(d.export));
  else if (d.quote !== undefined) {
    quote = [...new Set([...quote, ...d.quote.split(',').filter(Boolean)])]; drawQuote();
    if (d.shaft) { $('qLoad').value = want.load; $('qTravel').value = want.travel; }
    if (sheet.open) sheet.close();
    $('quote').scrollIntoView(); $('name').focus({ preventScroll: true });
  } else if (b.id === 'clearFilters') { Object.assign(list, { series: 'all', q: '', app: '' }); $('find').value = $('app').value = ''; markSeries('all'); drawCards(); }
});

/* ---------- Engineering estimates (same formulas as the original site) ---------- */
function ropeKg(c, travel) {
  const perM = c.ropeSpec.includes('13') ? .62 : c.ropeSpec.includes('10') ? .37 : .24;
  return Math.round(perM * parseInt(c.grooves) * (Math.max(6, travel) + 4) * (c.roping === '2:1' ? 2 : 1) * .5);
}
const sheaveRpm = (speed, mm, roping) => Math.round(speed * (roping === '2:1' ? 2 : 1) / (mm / 1000 * Math.PI) * 600) / 10;
function yearlyEnergy(load, speed) {
  const trip = load * .35 * 9.81 * 15 / 36e5, k = .85 + speed * .15, trips = 350 * 365;
  const geared = Math.round(trip / .58 * trips * 1.35 * k + 620), gearless = Math.round(trip / .88 * trips * 1.18 * k + 240);
  return { geared, gearless, saved: geared - gearless, co2: Math.round((geared - gearless) * .71) };
}

/* ---------- Selector ---------- */
const defaults = { drive: 'all', load: 680, speed: 1, travel: 30, roping: 'any' };
let want = { ...defaults };
function match() {
  return MACHINES.filter(m => want.drive === 'all' || m.category === want.drive).flatMap(m => {
    const c = m.configs.filter(c => c.loadKg >= want.load && c.speedMs >= want.speed - .01 && c.maxTravelM >= want.travel && (want.roping === 'any' || c.roping === want.roping))
      .sort((a, b) => a.loadKg - b.loadKg || a.speedMs - b.speedMs || a.powerKw - b.powerKw)[0];
    return c ? [{ m, c, rope: ropeKg(c, want.travel) }] : [];
  }).sort((a, b) => a.c.loadKg - b.c.loadKg || a.c.powerKw - b.c.powerKw);
}
function drawSelector() {
  $('load').value = want.load; $('travel').value = want.travel; $('roping').value = want.roping;
  $('loadOut').textContent = num(want.load) + ' kg'; $('travelOut').textContent = want.travel + ' m';
  markLoads(want.load);
  const r = match();
  $('matchCount').textContent = `${r.length} compatible model${r.length === 1 ? '' : 's'} found`;
  $('matches').innerHTML = r.length ? r.slice(0, 5).map(({ m, c, rope }, i) => { const spare = Math.round((c.loadKg - want.load) / want.load * 100); return `<article class="fit${i ? '' : ' best'}">
    <img src="${m.imageUrl}" width="560" height="460" alt=""><div><p class="meta">${i ? '' : '<b>Best Fit</b>'}<span>${m.category === 'geared' ? 'Geared KING' : 'Gearless PRINCE'}</span><span class="mono">Roping ${c.roping}</span><span class="mono">+${spare}% load margin</span></p><h3>${title(m)}</h3>
    ${grid([['Rated / Net Load', `${num(c.loadKg)} / ${num(c.loadKg - rope)} kg`], ['Power / Speed', `${c.powerKw} kW · ${sp(c.speedMs)} m/s`], ['Sheave &amp; RPM', `Φ${c.sheaveMm} · ${sheaveRpm(c.speedMs, c.sheaveMm, c.roping)}`], ['Rope &amp; Est. Wt.', `${c.ropeSpec}×${parseInt(c.grooves)} (~${rope} kg)`]])}</div>
    <div class="acts"><span>${m.dimensionsMm} mm, ${m.weightKg} kg</span>${cmpBtn(m)}<button class="btn soft sm" type="button" data-open="${m.id}">Inspect CAD</button><button class="btn sm" type="button" data-quote="${m.id}" data-shaft="1">Add to Quote</button></div></article>`; }).join('') +
    `<p class="note">${r.length > 5 ? `Showing the 5 closest fits of ${r.length}. ` : ''}Catalog loads exclude rope weight. Net load is an estimate at 50% counterweight balance.</p>`
    : `<div class="none"><h3>No standard machine covers this shaft</h3><p>Try a lower speed or travel height, or ask our engineers for a custom proposal.</p><button class="btn" type="button" data-quote="" data-shaft="1">Ask for a custom proposal</button></div>`;
  const e = yearlyEnergy(want.load, want.speed);
  $('energy').innerHTML = `<p class="split"><b class="h">Gearless Energy Advantage</b><b class="mono red">−${Math.round(e.saved / e.geared * 100)}% kWh / yr</b></p><p class="note">Estimated for a ${num(want.load)} kg shaft at ${sp(want.speed)} m/s, about 350 trips a day.</p>
    <div class="usage mono"><p class="split"><span>Worm Geared (KING)</span><span>${num(e.geared)} kWh</span></p><i></i><p class="split"><span>Gearless (PRINCE)</span><span>${num(e.gearless)} kWh</span></p><i class="r" style="width:${e.gearless / e.geared * 100}%"></i></div>
    <p class="split note"><span>Saves <b>${num(e.saved)} kWh</b></span><span>CO₂ cut <b>${num(e.co2)} kg</b></span></p>`;
}
const markLoads = segment($('loads'), [[272, '4P'], [408, '6P'], [544, '8P'], [680, '10P'], [1088, '16P'], [1360, '20P'], [2000, '29P'], [3000, 'Freight']].map(([v, l]) => [v, `${l} · ${v} kg`]), 680, v => { want.load = +v; drawSelector(); });
const markDrive = segment($('drive'), [['all', 'Any Drive'], ['gearless', 'Gearless'], ['geared', 'Geared']], 'all', v => { want.drive = v; drawSelector(); });
const markSpeed = segment($('speed'), [.5, .65, 1, 1.5, 1.75].map(v => [v, sp(v)]), 1, v => { want.speed = +v; drawSelector(); });
$('load').oninput = e => { want.load = +e.target.value; drawSelector(); };
$('travel').oninput = e => { want.travel = +e.target.value; drawSelector(); };
$('roping').onchange = e => { want.roping = e.target.value; drawSelector(); };
$('reset').onclick = () => { want = { ...defaults }; markDrive('all'); markSpeed(1); drawSelector(); };

/* ---------- Simulator ---------- */
const sim = { drive: 'gearless', speed: 1, load: 680, pos: .3, dir: 1, angle: 0, on: !matchMedia('(prefers-reduced-motion:reduce)').matches };
function drawStage() {
  const g = sim.drive === 'geared', y = g ? 66 : 150, roof = g ? 126 : 86;
  const spokes = [0, 60, 120, 180, 240, 300].map(a => `<path d="M0-12V-38" transform="rotate(${a})" stroke="#f5a623" stroke-width="9"/>`).join('');
  $('stage').innerHTML = `<rect x="160" y="${roof}" width="280" height="${586 - roof}" fill="#1c1e21"/>
    ${[1, 3, 5, 7, 9, 11].map((f, i) => `<path d="M150 ${570 - i * 68}h20" stroke="#7d838d" stroke-width="2"/><text x="142" y="${575 - i * 68}" text-anchor="end">${f}</text>`).join('')}
    <path d="M160 ${roof}V586H440V${roof}" fill="none" stroke="#7d838d" stroke-width="4"/>
    ${g ? `<path d="M146 126V8H454V126" fill="#33373d" stroke="#7d838d" stroke-width="4"/><path d="M146 126H262M280 126H362M380 126H454" stroke="#c6cad1" stroke-width="10"/><text x="158" y="32">Machine room</text>
      <rect x="352" y="42" width="80" height="50" rx="6" fill="#1f5fc4"/><path d="M370 42v50M388 42v50M406 42v50" stroke="#174a9b" stroke-width="4"/><circle cx="320" cy="66" r="44" fill="#1f5fc4"/>`
      : `<path d="M150 86H450" stroke="#c6cad1" stroke-width="10"/><text x="160" y="66">No machine room</text><rect x="284" y="92" width="72" height="84" rx="6" fill="#1f5fc4"/>`}
    <g id="ropes" fill="none" stroke="#e4e6ea" stroke-width="3"></g>
    <g transform="translate(320 ${y})"><g id="wheel"><circle r="44" fill="none" stroke="#f5a623" stroke-width="12"/>${spokes}<circle r="13" fill="#e4e6ea"/><circle r="4" cy="-7" fill="#1c1e21"/></g></g>
    <g id="cwt"><rect x="${g ? 341 : 350}" width="${g ? 58 : 68}" height="96" fill="#7d838d"/><path d="M${g ? 341 : 350} 24h${g ? 58 : 68}m0 24h-${g ? 58 : 68}m0 24h${g ? 58 : 68}" stroke="#4a4f57" stroke-width="3"/></g>
    <g id="car"><rect x="${g ? 205 : 191}" width="130" height="96" rx="3" fill="#b5121b"/><rect x="${g ? 215 : 201}" y="12" width="110" height="74" fill="#fff"/><path d="M${g ? 270 : 256} 12v74" stroke="#9aa0a9" stroke-width="2"/><text x="${g ? 270 : 256}" y="56" text-anchor="middle" style="fill:#1c1e21;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:6px">${num(sim.load)} kg</text></g>`;
  const rpm = sheaveRpm(sim.speed, g ? 530 : 320, g ? '1:1' : '2:1'), eff = g ? .72 : .9;
  const kw = Math.max(1.2, Math.round(.5 * sim.load * 9.81 * sim.speed / (1000 * eff) * 10) / 10);
  $('reads').innerHTML = [['Sheave Speed', rpm + ' rpm'], ['Rope Velocity', sp(sim.speed * (g ? 1 : 2)) + ' m/s'], ['Shaft Power', kw + ' kW'], ['Acoustic Level', `~${Math.round(g ? 61 + sim.speed * 6 : 48 + sim.speed * 4)} dBA`], ['Drive Efficiency', eff * 100 + '%'], ['Machine Room', g ? 'Required' : 'None']]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('wheel2').innerHTML = `<circle r="44" fill="none" stroke="#f5a623" stroke-width="9"/><circle r="36" fill="none" stroke="#f5a623" stroke-dasharray="3 4"/>${spokes}<circle r="13" fill="#e4e6ea"/><circle r="4" cy="-7" fill="#b5121b"/>`;
  $('simTitle').textContent = g ? 'KING · 1:1 worm-geared drive · Φ530 mm sheave' : 'PRINCE MRL · 2:1 direct drive · Φ320 mm sheave';
  $('crossSpec').innerHTML = [['Sheave dia.', g ? 'Φ530 mm' : 'Φ320 mm'], ['Roping', g ? '1:1' : '2:1'], ['Torque', Math.round(kw * 1000 / (rpm * 2 * Math.PI / 60)) + ' Nm'], ['Brake', g ? '110/220V DC' : '110V DC'], ['Lubrication', g ? 'Gear oil' : 'Oil-free']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  place();
}
function place() {
  const g = sim.drive === 'geared', y = g ? 66 : 150, span = 226, car = 478 - sim.pos * span, cw = 252 + sim.pos * span;
  $('car').setAttribute('transform', `translate(0 ${car})`); $('cwt').setAttribute('transform', `translate(0 ${cw})`);
  for (const w of ['wheel', 'wheel2']) $(w).setAttribute('transform', `rotate(${sim.angle})`);
  const floor = `Floor ${String(1 + Math.round(sim.pos * 11)).padStart(2, '0')} / 12 · ${sim.dir > 0 ? 'UP' : 'DOWN'}`;
  if ($('simFloor').textContent !== floor) $('simFloor').textContent = floor;
  const p = t => t - 16; // pulley centre above car and counterweight
  $('ropes').innerHTML = g ? `<path d="M270 ${car}V${y}A50 50 0 0 1 370 ${y}V${cw}"/>`
    : `<path d="M242 90V${p(car)}A14 14 0 0 0 270 ${p(car)}V${y}A50 50 0 0 1 370 ${y}V${p(cw)}A14 14 0 0 0 398 ${p(cw)}V90"/><circle cx="256" cy="${p(car)}" r="11" fill="#f5a623" stroke="none"/><circle cx="384" cy="${p(cw)}" r="11" fill="#f5a623" stroke="none"/>`;
}
let last = 0, visible = true;
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (sim.on && visible) {
    const px = sim.speed * 48 * dt * sim.dir;
    sim.pos += px / 226;
    if (sim.pos >= 1 || sim.pos <= 0) { sim.pos = Math.min(1, Math.max(0, sim.pos)); sim.dir *= -1; }
    sim.angle = (sim.angle + px * (sim.drive === 'geared' ? 1 : 2) / 50 * 180 / Math.PI) % 360;
    place();
  }
  requestAnimationFrame(tick);
}
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($('stage'));
segment($('simDrive'), [['gearless', 'Gearless MRL (2:1)'], ['geared', 'Geared Worm (1:1)']], sim.drive, v => { sim.drive = v; drawStage(); });
segment($('simSpeed'), [.65, 1, 1.5, 1.75].map(v => [v, sp(v)]), 1, v => { sim.speed = +v; drawStage(); });
segment($('simLoad'), [408, 680, 1088, 2000].map(v => [v, num(v)]), 680, v => { sim.load = +v; drawStage(); });
const playLabel = () => { $('play').textContent = sim.on ? 'Pause' : 'Run'; };
$('flip').onclick = () => { sim.dir *= -1; place(); };
$('play').onclick = () => { sim.on = !sim.on; playLabel(); };

/* ---------- FAQ ---------- */
const faq = { topic: 'all', q: '' };
function drawFaq() {
  const q = faq.q.trim().toLowerCase();
  const found = FAQS.filter(f => (faq.topic === 'all' || f.category === faq.topic) && (!q || [f.question, f.answer, f.specNote, f.seriesScope, ...f.keywords].join(' ').toLowerCase().includes(q)));
  $('answers').innerHTML = found.map((f, i) => `<details${i ? '' : ' open'}><summary><span><small>${{ maintenance: 'Maintenance', warranty: 'Warranty', 'technical-support': 'Technical Support' }[f.category]} · ${f.seriesScope}</small>${f.question}</span></summary><p>${f.answer}</p><p class="note mono">${f.specNote}</p></details>`).join('') || '<div class="none">Nothing on that yet. Call or email the engineering desk and we will answer it.</div>';
}
segment($('topics'), [['all', 'All Topics'], ['maintenance', 'Maintenance'], ['warranty', 'Warranty'], ['technical-support', 'Technical Support']], 'all', v => { faq.topic = v; drawFaq(); });
$('ask').oninput = e => { faq.q = e.target.value; drawFaq(); };

/* ---------- Quote request ---------- */
function drawQuote() {
  $('picked').innerHTML = quote.map(id => `<button type="button" data-unpick="${id}" aria-label="Remove ${byId(id).model}">${byId(id).model} ×</button>`).join('');
  $('pick').innerHTML = '<option value="">Add a machine, or leave empty for our advice</option>' + MACHINES.filter(m => !quote.includes(m.id)).map(m => `<option value="${m.id}">${m.model}, up to ${num(m.dutyLoadMaxKg)} kg</option>`).join('');
}
$('pick').onchange = e => { if (e.target.value) { quote.push(e.target.value); drawQuote(); } };
$('picked').onclick = e => { const id = e.target.dataset.unpick; if (id) { quote = quote.filter(x => x !== id); drawQuote(); $('pick').focus(); } };
const checks = {
  name: v => v.length > 1 || 'Enter your full name.', company: v => !!v || 'Enter your company name.',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter an email like name@company.com.',
  phone: v => { const n = v.replace(/\D/g, '').length; return n > 7 && n < 16 || 'Enter a phone number with 8 to 15 digits.'; }, city: v => !!v || 'Enter the city or project site.'
};
function check(id) {
  const el = $(id), ok = checks[id](el.value.trim());
  $(id + 'Err')?.remove(); el.removeAttribute('aria-describedby'); el.setAttribute('aria-invalid', ok !== true);
  if (ok !== true) { el.insertAdjacentHTML('afterend', `<p class="err" id="${id}Err">${ok}</p>`); el.setAttribute('aria-describedby', id + 'Err'); }
  return ok === true;
}
Object.keys(checks).forEach(id => { $(id).oninput = () => $(id).getAttribute('aria-invalid') === 'true' && check(id); });
const formKey = () => WEB3FORMS_KEY.trim();
function openEmail(subject, body) {
  location.href = `mailto:kaynoxx-karma@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
if (formKey()) {
  $('send').textContent = 'Send request';
  $('sent').textContent = 'Your details go to the Karma Enterprises sales desk through Web3Forms.';
}
$('rfq').onsubmit = async e => {
  e.preventDefault();
  if ($('send').disabled) return;
  const bad = Object.keys(checks).filter(id => !check(id));
  if (bad.length) return $(bad[0]).focus();
  const v = id => $(id).value.trim(), models = quote.map(id => byId(id).model).join(', ') || 'Please recommend';
  const subject = `Quote request: ${models}, ${v('city')}`;
  const body = `Machines: ${models}\nDuty load: ${v('qLoad') || '-'} kg\nTravel height: ${v('qTravel') || '-'} m\nProject site: ${v('city')}\nNotes: ${v('notes') || '-'}\n\n${v('name')}\n${v('company')}\n${v('email')}\n${v('phone')}`;
  if (!formKey()) {
    openEmail(subject, body);
    $('sent').textContent = 'Your email app should now be open with the request filled in. Press send there to reach us. If nothing opened, write to kaynoxx-karma@gmail.com or call +91 99255 77565.';
    return;
  }
  const email = v('email'), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  $('send').disabled = true; $('send').textContent = 'Sending…'; $('sent').textContent = '';
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: formKey(), subject, from_name: 'Karma Enterprises website', name: v('name'), company: v('company'), email, phone: v('phone'), message: body, botcheck: $('botcheck').checked })
    });
    const reply = await r.json();
    if (!r.ok || !reply.success) throw new Error(reply.message);
    $('rfq').reset(); quote = []; drawQuote();
    $('sent').textContent = `Request sent. Our engineers will reply to ${email} within one business day.`;
  } catch {
    $('sent').textContent = 'We could not confirm that your request was sent. Your details are still here, so you can try again or ';
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'text', textContent: 'send it by email instead' });
    b.onclick = () => openEmail(subject, body);
    $('sent').append(b);
  } finally {
    clearTimeout(timer); $('send').disabled = false; $('send').textContent = 'Send request';
  }
};

drawCards(); drawSelector(); drawStage(); playLabel(); drawFaq(); drawQuote(); requestAnimationFrame(tick);
