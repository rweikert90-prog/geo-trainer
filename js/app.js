/* Geo-Trainer – Version 1
   Reine Web-App ohne Server. Daten kommen aus /data, Fortschritt liegt im Browser (localStorage). */
{
'use strict';

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = s => String(s ?? '').replace(/\*\*/g, '');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const wpick = (items, w) => { const tot = items.reduce((s, x) => s + w(x), 0); let r = Math.random() * tot; for (const x of items) { r -= w(x); if (r <= 0) return x; } return items[items.length - 1]; };
const pad = n => String(n).padStart(2, '0');
const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
const weekId = s => { const d = parseDay(s); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return dayStr(d); };
const ICON = {
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 1-3s-3 1-3 6a6 6 0 0 0 12 0c0-6-6-9-6-12z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>'
};
const imgTag = (src, alt, cls = '', cap = '') =>
  `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" class="${cls}${/\.svg($|\?)/i.test(src) ? ' contain' : ''}" data-fb="${esc(cap || alt)}">`;
// Bild lädt nicht → grauer Platzhalter mit Beschriftung
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName !== 'IMG' || t.dataset.fb === undefined) return;
  const ph = document.createElement('div');
  const isFlag = t.classList.contains('flag');
  ph.className = 'ph' + (isFlag ? ' ' + t.className : '');
  ph.innerHTML = isFlag ? '<span></span>' : ICON.image + '<span></span>';
  ph.querySelector('span').textContent = t.dataset.fb || 'Bild nicht verfügbar';
  if (!isFlag) ph.style.height = t.clientHeight ? t.clientHeight + 'px' : '';
  t.replaceWith(ph);
}, true);

/* ---------- Speicher ---------- */
const KEY = 'geotrainer.v1';
const DEFAULT = { v: 1, name: '', scope: { type: 'welt' }, goal: 20, voice: false, xp: 0,
  streak: { n: 0, last: null, freeze: null }, day: { d: null, n: 0, xp: 0 },
  lt: {}, cs: {}, cat: {}, conf: {}, done: {}, seen: {}, days: {}, created: null };
let S;
function load() {
  try { S = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch { S = structuredClone(DEFAULT); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Speichern nicht möglich – ist privates Surfen aktiv?'); } }

/* ---------- Daten ---------- */
let C = [], BY = {}, CONT = [], TOPICS = [], PATHS = {}, FIXED = [], EXAM = {}, ISO = {};
async function loadData() {
  const get = p => fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
  const [c, t, l, f, iso] = await Promise.all([get('data/countries.json'), get('data/topics.json'), get('data/learning_paths.json'), get('data/fixed_questions.json'), get('data/iso_numeric.json')]);
  C = c.countries; CONT = c.continents; TOPICS = t.topics; PATHS = l.paths; FIXED = f.questions; EXAM = f.exam; ISO = iso;
  C.forEach(x => { BY[x.id] = x; x.imgs = {}; (x.images || []).forEach(i => (x.imgs[i.category] ||= []).push(i)); });
}
const contName = id => (CONT.find(c => c.id === id) || {}).name || id;

/* ---------- Bereich (Welt / Kontinent / Land) ---------- */
function scopeCountries(sc = S.scope) {
  if (sc.type === 'kontinent') return C.filter(c => c.continent === sc.id);
  if (sc.type === 'land') return BY[sc.id] ? [BY[sc.id]] : [];
  return C;
}
function scopeLabel(sc = S.scope) {
  if (sc.type === 'kontinent') return contName(sc.id);
  if (sc.type === 'land') return BY[sc.id]?.name || 'Land';
  return 'Ganze Welt';
}

/* ---------- Fortschritt je Land ---------- */
function status(id) {
  const h = S.cs[id] || [];
  const last = h.slice(-10);
  if (last.length >= 5 && last.filter(Boolean).length / last.length >= 0.9) return 'sicher';
  if (h.length || S.seen[id]) return 'gelernt';
  return 'neu';
}
const STATUS_LABEL = { sicher: 'sicher', gelernt: 'gelernt', neu: 'neu' };
function progress(list) {
  const r = { sicher: 0, gelernt: 0, neu: 0 };
  list.forEach(c => r[status(c.id)]++);
  r.pct = list.length ? Math.round(r.sicher / list.length * 100) : 0;
  return r;
}

/* ---------- Tagesserie, Tagesziel, Punkte ---------- */
function streakNow() {
  const t = dayStr(), l = S.streak.last;
  if (!l) return 0;
  const d = diffDays(l, t);
  if (d <= 1) return S.streak.n;
  if (d === 2 && S.streak.freeze !== weekId(t)) return S.streak.n;
  return 0;
}
function touchDay() {
  const t = dayStr();
  if (S.day.d !== t) S.day = { d: t, n: 0, xp: 0 };
  if (S.streak.last !== t) {
    const d = S.streak.last ? diffDays(S.streak.last, t) : 99;
    if (d === 1) S.streak.n++;
    else if (d === 2 && S.streak.freeze !== weekId(t)) { S.streak.n++; S.streak.freeze = weekId(t); toast('Serien-Schutz eingesetzt – deine Serie bleibt!'); }
    else S.streak.n = 1;
    S.streak.last = t;
  }
}
const RANKS = [[0, 'Tourist'], [300, 'Rucksackreisender'], [1500, 'Entdecker'], [4000, 'Weltenbummler'], [9000, 'Geo-Profi'], [20000, 'Geo-Legende']];
function rank(xp = S.xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const next = RANKS[i + 1];
  return { name: RANKS[i][1], next: next ? next[1] : null, need: next ? next[0] - xp : 0, pct: next ? (xp - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 };
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Noch wach' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Späte Runde';
}

/* ---------- Vorlesen ---------- */
let VOICE = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^de(-|_|$)/i.test(v.lang));
  VOICE = vs.find(v => /premium|enhanced|natural|google/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!('speechSynthesis' in window)) { toast('Dein Browser kann leider nicht vorlesen.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain(text));
  u.lang = 'de-DE'; if (VOICE) u.voice = VOICE; u.rate = 1;
  speechSynthesis.speak(u);
}
const stopSpeak = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };

/* ---------- Fragen-Erzeugung ---------- */
// Gruppen = das, was man im Quiz auswählen kann
const GROUPS = {
  auto: { label: 'Google-Auto', w: 3 }, poller: { label: 'Poller', w: 3 }, kennzeichen: { label: 'Kennzeichen', w: 3 },
  erkenner: { label: 'Sofort-Erkenner', w: 3 }, fahrseite: { label: 'Fahrseite', w: 2 }, flagge: { label: 'Flaggen', w: 2 },
  mast: { label: 'Strommasten', w: 2 }, schilder: { label: 'Schilder', w: 2 }, schrift: { label: 'Schriften', w: 1.5 },
  grundlagen: { label: 'Grundlagen', w: 1 }, domain: { label: 'Domain & Vorwahl', w: 1 }, bier: { label: 'Biermarken', w: 0.7 }
};
const IMG_Q = {
  car: ['auto', 'Zu welchem Land gehört dieses Google-Auto?'],
  follow_car: ['auto', 'In welchem Land fährt dieses Begleitfahrzeug hinter dem Google-Auto?'],
  bollard: ['poller', 'Aus welchem Land stammt dieser Poller?'],
  pole: ['mast', 'In welchem Land steht dieser Strommast?'],
  plate: ['kennzeichen', 'Zu welchem Land gehört dieses Kennzeichen?'],
  stop: ['schilder', 'In welchem Land steht dieses Stoppschild?'],
  chevron: ['schilder', 'Aus welchem Land stammt diese Kurventafel?'],
  direction: ['schilder', 'In welchem Land steht dieser Wegweiser?'],
  flag: ['flagge', 'Welches Land hat diese Flagge?']
};
const REV_Q = { flag: ['flagge', 'Welche Flagge gehört zu %s?'], bollard: ['poller', 'Welcher Poller steht in %s?'], plate: ['kennzeichen', 'Welches Kennzeichen gehört zu %s?'] };
const FIXED_GROUP = { script: 'schrift', signs: 'schilder', basics: 'grundlagen', camera: 'grundlagen', coverage: 'grundlagen', lines: 'grundlagen', strategy: 'grundlagen', confusion: 'grundlagen' };
// Kategorie-Namen aus den Lernpfaden → Gruppen
const CAT2GROUP = { car: 'auto', follow_car: 'auto', bollard: 'poller', bollard_reverse: 'poller', pole: 'mast', plate: 'kennzeichen', plate_reverse: 'kennzeichen',
  stop: 'schilder', chevron: 'schilder', direction: 'schilder', signs: 'schilder', flag: 'flagge', flag_reverse: 'flagge', driving_side: 'fahrseite',
  unique_clue: 'erkenner', domain: 'domain', domain_reverse: 'domain', phone: 'domain', script: 'schrift', beer: 'bier',
  basics: 'grundlagen', camera: 'grundlagen', coverage: 'grundlagen', lines: 'grundlagen', strategy: 'grundlagen', confusion: 'grundlagen' };
const TOPIC2GROUP = { 'autos-metas': ['auto'], poller: ['poller'], strommasten: ['mast'], kennzeichen: ['kennzeichen'], 'schilder-autobahnen': ['schilder'],
  flaggen: ['flagge'], fahrseite: ['fahrseite'], schriften: ['schrift'], 'schriften-unterscheiden': ['schrift'], 'sofort-erkenner': ['erkenner'],
  'domains-alltag': ['domain'], 'bier-tankstellen': ['bier'], kameras: ['grundlagen'], abdeckung: ['grundlagen'], 'grundlagen-modi': ['grundlagen'],
  strategie: ['grundlagen'], verwechslungen: ['grundlagen', 'erkenner'], strassenlinien: ['grundlagen'] };
const freqW = c => ({ 3: 3, 2: 2, 1: 1 })[c.frequency] || 1;

// Was kann für ein Land in einer Gruppe gefragt werden?
function recipes(c, g) {
  const r = [];
  for (const [cat, [grp]] of Object.entries(IMG_Q)) if (grp === g) (c.imgs[cat] || []).forEach((_, i) => r.push(`img:${cat}|${c.id}|${i}`));
  for (const [cat, [grp]] of Object.entries(REV_Q)) if (grp === g && c.imgs[cat]?.length) r.push(`rev:${cat}|${c.id}`);
  if (g === 'fahrseite' && c.driving_side) r.push(`side|${c.id}`, `sidemulti|${c.id}`);
  if (g === 'domain') { if (c.domain) r.push(`dom|${c.id}`, `domrev|${c.id}`); if (c.phone_code) r.push(`phone|${c.id}`); }
  if (g === 'bier') (c.beer || []).forEach((_, i) => r.push(`beer|${c.id}|${i}`));
  if (g === 'schrift') Object.values(SCRIPTS).forEach(d => (d.samples || []).forEach(([id, a], i) => { if (id === c.id && a) r.push(`scr|${c.id}|${encodeURIComponent(a)}`); }));
  if (g === 'erkenner') (c.unique_clues_rated || []).forEach((u, i) => {
    const t = u.clue.toLowerCase(), leaks = [c.name, c.name_en].some(n => t.includes(n.toLowerCase().slice(0, 5)));
    if (!leaks && (u.reliability !== 'hinweis' || c.unique_clues_rated.length < 2)) r.push(`clue|${c.id}|${i}`);
  });
  return r;
}
// Fragen ohne Länderbezug (Kamera, Grundbegriffe, Strategie) passen in jeden Bereich
const CONCEPT_Q = new Set(['q01910', 'q01911', 'q01912', 'q01913', 'q01914', 'q01920', 'q01921', 'q01922', 'q01923', 'q01924', 'q01925', 'q01926', 'q01953']);
function fixedFor(countries, groups) {
  const ids = new Set(countries.map(c => c.id)), conts = new Set(countries.map(c => c.continent));
  const single = countries.length === 1, world = countries.length >= C.length;
  return FIXED.filter(q => {
    if (!groups.includes(FIXED_GROUP[q.category])) return false;
    const qc = q.scope.countries || [], qk = q.scope.continents || [];
    if (single) return qc.some(x => ids.has(x));
    if (world) return true;
    if (q.category === 'script') return false; // im Bereich: Schriftfragen werden mit passenden Ländern neu erzeugt
    if (CONCEPT_Q.has(q.id)) return true;
    if (qc.length) return qc.some(x => ids.has(x));
    return qk.length > 0 && qk.some(x => conts.has(x));
  });
}
// Ablenker: zuerst bekannte Verwechslungen, dann Nachbarregion, dann Kontinent, dann Welt
const SAME_FLAG = [['id', 'mc'], ['ro', 'td']];
const sameFlag = (a, b) => SAME_FLAG.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
let POOL = null; // Länder, aus denen Antwortmöglichkeiten kommen dürfen (gewählter Bereich)
function poolFor(countries) {
  if (countries.length >= 4) return countries;
  const conts = new Set(countries.map(c => c.continent));
  return C.filter(c => conts.has(c.continent));
}
function distractors(c, n, ok = () => true) {
  const P = POOL && POOL.length ? POOL : C, inP = new Set(P.map(x => x.id));
  const conf = shuffle((c.confusions || []).flatMap(x => x.with_countries || []).filter(id => inP.has(id)).map(id => BY[id]).filter(Boolean));
  const tiers = [conf, shuffle(P.filter(x => x.subregion === c.subregion)), shuffle(P.filter(x => x.continent === c.continent)), shuffle(P), shuffle(C.filter(x => x.continent === c.continent)), shuffle(C)];
  const out = [], seen = new Set([c.id]);
  for (const t of tiers) for (const x of t) {
    if (out.length >= n) return out;
    if (seen.has(x.id) || !ok(x) || sameFlag(c.id, x.id)) continue;
    if (t === conf && out.length >= Math.ceil(n / 2) + 1) continue;
    seen.add(x.id); out.push(x);
  }
  return out;
}
const L = ['a', 'b', 'c', 'd', 'e', 'f'];
function countryOpts(c, others, extra = {}) {
  const list = shuffle([c, ...others]);
  return { options: list.map((x, i) => Object.assign({ id: L[i], text: x.name, country: x.id }, extra.map ? extra.map(x) : {})), correct: [L[list.indexOf(c)]] };
}
function clueLine(c) {
  const u = (c.unique_clues_rated || []).slice().sort((a, b) => ['eindeutig', 'stark', 'hinweis'].indexOf(a.reliability) - ['eindeutig', 'stark', 'hinweis'].indexOf(b.reliability));
  return u.length ? `Sofort-Erkenner: ${u.slice(0, 3).map(x => x.clue).join(', ')}.` : '';
}
function build(key) {
  const [head, cc, extra] = key.split('|');
  if (head === 'fixed') {
    const q = FIXED.find(x => x.id === cc); if (!q) return null;
    return { key, group: FIXED_GROUP[q.category], text: q.question, image: q.image, options: q.options.map(o => ({ ...o })), correct: q.correct.slice(),
      multi: q.type === 'multi', explanation: q.explanation, topic: q.topic, country: (q.scope.countries || []).length === 1 ? q.scope.countries[0] : null };
  }
  const c = BY[cc]; if (!c) return null;
  const base = { key, country: c.id };
  if (head.startsWith('img:')) {
    const cat = head.slice(4), im = (c.imgs[cat] || [])[+extra]; if (!im) return null;
    const metaTxt = cat === 'car' || cat === 'follow_car' ? c.meta?.google_car : cat === 'bollard' ? c.meta?.bollard : cat === 'pole' ? c.meta?.pole : '';
    const cap = plain(im.caption);
    const exp = [`Richtig ist ${c.name}.`, metaTxt && !cap.includes(plain(metaTxt)) ? plain(metaTxt) + '.' : '', cap.includes('–') ? cap.split('–').slice(1).join('–').trim() : '', clueLine(c)].filter(Boolean).join(' ');
    const others = distractors(c, 3);
    return { ...base, group: IMG_Q[cat][0], text: IMG_Q[cat][1], image: im.url, imageCap: im.category_label, ...countryOpts(c, others), explanation: exp, topic: null };
  }
  if (head.startsWith('rev:')) {
    const cat = head.slice(4), im = pick(c.imgs[cat]);
    const others = distractors(c, 3, x => x.imgs[cat]?.length);
    const o = countryOpts(c, others, { map: x => ({ image: x === c ? im.url : pick(x.imgs[cat]).url, hideText: true }) });
    return { ...base, group: REV_Q[cat][0], text: REV_Q[cat][1].replace('%s', c.name), ...o, imgOpts: true, explanation: `So sieht es in ${c.name} aus. ${clueLine(c)}` };
  }
  if (head === 'side') {
    const left = c.driving_side === 'links';
    return { ...base, group: 'fahrseite', text: `Auf welcher Straßenseite fährt man in ${c.name}?`, options: [{ id: 'a', text: 'Links' }, { id: 'b', text: 'Rechts' }], correct: [left ? 'a' : 'b'],
      explanation: `In ${c.name} herrscht ${left ? 'Links' : 'Rechts'}verkehr.${left ? ' Linksverkehr grenzt stark ein – merk dir diese Länder gut!' : ''}` };
  }
  if (head === 'sidemulti') {
    const pool = shuffle(distractors(c, 6)).slice(0, 4);
    const list = shuffle([c, ...pool]);
    if (!list.some(x => x.driving_side === 'links')) {
      const l = shuffle(C.filter(x => x.driving_side === 'links' && !list.includes(x) && x.continent === c.continent))[0] || shuffle(C.filter(x => x.driving_side === 'links' && !list.includes(x)))[0];
      const k = list.findIndex(x => x !== c); if (l && k >= 0) list[k] = l;
    }
    const opts = shuffle(list);
    const left = opts.filter(x => x.driving_side === 'links');
    return { ...base, country: null, group: 'fahrseite', multi: true, text: 'Welche dieser Länder haben Linksverkehr?', options: opts.map((x, i) => ({ id: L[i], text: x.name, country: x.id })),
      correct: opts.map((x, i) => x.driving_side === 'links' ? L[i] : null).filter(Boolean),
      explanation: `Linksverkehr: ${left.map(x => x.name).join(', ')}. Alle anderen fahren rechts.` };
  }
  if (head === 'dom') {
    const others = distractors(c, 3, x => x.domain && x.domain !== c.domain);
    return { ...base, group: 'domain', text: `Auf einem Schild steht eine Internetadresse mit „${c.domain}“. Welches Land?`, ...countryOpts(c, others), explanation: `${c.domain} ist die Endung von ${c.name}.` };
  }
  if (head === 'domrev') {
    const others = distractors(c, 3, x => x.domain && x.domain !== c.domain);
    const list = shuffle([c, ...others]);
    return { ...base, group: 'domain', text: `Welche Internet-Endung hat ${c.name}?`, options: list.map((x, i) => ({ id: L[i], text: x.domain })), correct: [L[list.indexOf(c)]], explanation: `${c.name} hat die Endung ${c.domain}.` };
  }
  if (head === 'phone') {
    const others = distractors(c, 3, x => x.phone_code && x.phone_code !== c.phone_code);
    return { ...base, group: 'domain', text: `Auf einem Schild steht eine Telefonnummer mit „${c.phone_code}“. Welches Land?`, ...countryOpts(c, others), explanation: `${c.phone_code} ist die Vorwahl von ${c.name}.` };
  }
  if (head === 'scr') {
    const word = decodeURIComponent(extra);
    const sc = Object.entries(SCRIPTS).find(([, d]) => (d.samples || []).some(x => x[0] === c.id && x[1] === word));
    const myScripts = new Set((c.scripts || []).map(s => s.script));
    const others = distractors(c, 3, x => !(x.scripts || []).some(s => myScripts.has(s.script)) || (sc && sc[0] === 'Kyrillisch' && x.scripts.some(s => s.script === 'Kyrillisch')));
    const letters = sc && sc[1].letters && sc[1].letters[c.id];
    return { ...base, group: 'schrift', text: `Auf einem Schild steht „${word}“. Wo bist du?`, ...countryOpts(c, others),
      explanation: `Das ist ${sc ? sc[0] : 'die Schrift'} – ${c.name}.${letters ? ' Erkennungszeichen: ' + letters + '.' : ''} ${sc ? sc[1].how : ''}` };
  }
  if (head === 'beer') {
    const b = c.beer[+extra]; if (!b) return null;
    const others = distractors(c, 3, x => !(x.beer || []).includes(b));
    return { ...base, group: 'bier', text: `Du siehst Werbung für das Bier „${b}“. In welchem Land bist du wahrscheinlich?`, ...countryOpts(c, others), explanation: `${b} ist eine typische Biermarke in ${c.name}.` };
  }
  if (head === 'clue') {
    const u = c.unique_clues_rated[+extra]; if (!u) return null;
    const others = distractors(c, 3, x => !(x.unique_clues || []).includes(u.clue));
    const rel = { eindeutig: 'ein eindeutiger', stark: 'ein starker', hinweis: 'ein' }[u.reliability] || 'ein';
    return { ...base, group: 'erkenner', text: `Welches Land erkennst du an diesem Hinweis: „${u.clue}“?`, ...countryOpts(c, others),
      explanation: `„${u.clue}“ ist ${rel} Hinweis auf ${c.name}. ${clueLine(c)}` };
  }
  return null;
}
// Eine neue Frage für eine Sitzung erzeugen
function nextQuestion(sess) {
  const countries = sess.countries, groups = sess.groups;
  const fixedPool = fixedFor(countries, groups).filter(q => !sess.used.has('fixed|' + q.id));
  for (let tries = 0; tries < 40; tries++) {
    const g = wpick(groups, x => GROUPS[x].w);
    const fixedHere = fixedPool.filter(q => FIXED_GROUP[q.category] === g);
    const useFixed = fixedHere.length && (g === 'schrift' || g === 'grundlagen' || Math.random() < 0.15);
    let key;
    if (useFixed) key = 'fixed|' + pick(fixedHere).id;
    else {
      const cand = countries.filter(c => recipes(c, g).length);
      if (!cand.length) continue;
      const c = countries.length === 1 ? cand[0] : wpick(cand, freqW);
      const rs = recipes(c, g).filter(k => !sess.used.has(k));
      if (!rs.length) continue;
      key = pick(rs);
    }
    if (sess.used.has(key)) continue;
    const q = build(key);
    if (q) { sess.used.add(key); return q; }
  }
  return null;
}

/* ---------- Lernkartei (Leitner, 5 Fächer) ---------- */
const BOX_DAYS = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 21 };
function lt(key, ok) {
  const e = S.lt[key] || { b: 0 };
  e.b = ok ? Math.min(5, Math.max(1, e.b) + 1) : 1;
  e.d = addDays(dayStr(), BOX_DAYS[e.b]);
  S.lt[key] = e;
}
function dueKeys(countries) {
  const t = dayStr(), ids = countries ? new Set(countries.map(c => c.id)) : null;
  return Object.entries(S.lt).filter(([k, e]) => e.b < 5 && e.d <= t && (!ids || k.startsWith('fixed|') || ids.has(k.split('|')[1]))).map(([k]) => k);
}

/* ---------- Toast & Lightbox ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
function lightbox(src, cap) { const lb = $('#lightbox'); lb.querySelector('img').src = src; lb.querySelector('img').style.background = /\.svg/i.test(src) ? '#F2F5FA' : ''; lb.querySelector('.lb-cap').textContent = plain(cap || ''); lb.hidden = false; }
$('#lightbox').addEventListener('click', e => { if (e.target.tagName !== 'IMG') $('#lightbox').hidden = true; });

/* ---------- Router ---------- */
const view = $('#view');
let SESSION = null;
function back(fallback) { if (window.__nav > 0) history.back(); else go(fallback); }
window.__nav = 0; window.addEventListener('hashchange', () => window.__nav++);
window.geoBack = back;
function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }
function render() {
  stopSpeak();
  document.querySelector('.sheet')?.remove();
  const h = location.hash.slice(1) || 'start';
  if (!S.name) { $('#tabbar').hidden = true; return vOnboarding(); }
  const [r, ...rest] = h.split('-'); const arg = rest.join('-');
  $('#tabbar').hidden = r === 'spiel';
  document.querySelectorAll('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === ({ land: 'suche', thema: 'lernen', lektion: 'lernen', atlas: 'lernen', karte: 'suche', profil: 'start' }[r] || r)));
  const V = { start: vStart, lernen: vLernen, lektion: vLektion, thema: vThema, atlas: vAtlas, quiz: vQuiz, spiel: vSpiel, suche: vSuche, land: vLand, karte: vKarte, profil: vProfil }[r] || vStart;
  V(arg);
  if (r !== 'spiel') window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);

/* ---------- Ansicht: Willkommen ---------- */
function vOnboarding() {
  view.innerHTML = `<form class="onb" id="onb">
    <div class="globe">${ICON.globe}</div>
    <div class="stack" style="gap:8px"><h1 style="font-size:34px">Willkommen beim Geo-Trainer!</h1>
    <p class="muted" style="margin:0">Hier lernst du, jedes GeoGuessr-Land in Sekunden zu erkennen – Schritt für Schritt, jeden Tag ein bisschen.</p></div>
    <div><label class="lbl" for="nm">Wie heißt du?</label><input id="nm" type="text" autocomplete="given-name" maxlength="30" placeholder="Dein Vorname" required></div>
    <button class="btn btn-primary" type="submit">Los geht's ${ICON.arrow}</button>
    <p class="muted small" style="margin:0">Dein Name und dein Fortschritt bleiben nur auf diesem Gerät.</p></form>`;
  $('#nm').focus();
  $('#onb').addEventListener('submit', e => {
    e.preventDefault(); const n = $('#nm').value.trim(); if (!n) return;
    S.name = n; S.created = dayStr(); save();
    toast(`Schön, dass du da bist, ${n}!`); go('start'); render();
  });
}

/* ---------- Ansicht: Start ---------- */
function ringSvg(size, stroke, pct, color = 'var(--teal)') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${(c * Math.min(1, pct)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}
function scopePicker() {
  const t = S.scope.type;
  let sub = '';
  if (t === 'kontinent') sub = `<div class="chips">${CONT.map(c => `<button class="chip ${S.scope.id === c.id ? 'sel' : ''}" data-cont="${c.id}">${esc(c.name.split(',')[0])}</button>`).join('')}</div>`;
  if (t === 'land') sub = `<select id="landsel" aria-label="Land wählen">${CONT.map(k => `<optgroup label="${esc(k.name)}">${C.filter(c => c.continent === k.id).sort((a, b) => a.name.localeCompare(b.name, 'de')).map(c => `<option value="${c.id}" ${S.scope.id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  return `<div class="stack" style="gap:10px"><div class="seg" role="group" aria-label="Lernbereich">
    ${[['welt', 'Welt'], ['kontinent', 'Kontinent'], ['land', 'Land']].map(([k, l]) => `<button data-scope="${k}" class="${t === k ? 'sel' : ''}" aria-pressed="${t === k}">${l}</button>`).join('')}</div>${sub}</div>`;
}
function bindScope(after) {
  view.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => {
    const k = b.dataset.scope;
    if (k === 'welt') S.scope = { type: 'welt' };
    if (k === 'kontinent') S.scope = { type: 'kontinent', id: S.scope.type === 'kontinent' ? S.scope.id : (BY[S.scope.id]?.continent || 'europa') };
    if (k === 'land') S.scope = { type: 'land', id: S.scope.type === 'land' ? S.scope.id : 'de' };
    save(); after();
  });
  view.querySelectorAll('[data-cont]').forEach(b => b.onclick = () => { S.scope = { type: 'kontinent', id: b.dataset.cont }; save(); after(); });
  const ls = $('#landsel', view); if (ls) ls.onchange = () => { S.scope = { type: 'land', id: ls.value }; save(); after(); };
}
function nextLesson() {
  const p = pathFor();
  if (!p) return null;
  const items = lessonsOf(p.id);
  const i = items.findIndex((_, k) => !S.done[`${p.id}:${k}`]);
  return i < 0 ? { done: true, p, items } : { p, i, it: items[i], items };
}
function topConfusion() {
  const e = Object.entries(S.conf).sort((a, b) => b[1] - a[1])[0];
  if (!e || e[1] < 2) return null;
  const [a, b] = e[0].split('>'); return BY[a] && BY[b] ? { real: BY[a], said: BY[b], n: e[1] } : null;
}
function vStart() {
  const list = scopeCountries(), pr = progress(list), st = streakNow(), today = S.day.d === dayStr() ? S.day : { n: 0, xp: 0 };
  const goalPct = today.n / S.goal, rk = rank(), nl = nextLesson(), due = dueKeys(list).length, tc = topConfusion();
  const doneToday = S.streak.last === dayStr();
  const headline = doneToday ? (today.n >= S.goal ? `Tagesziel geschafft – stark!` : `Tag ${st} läuft. Weiter so!`) : st > 0 ? `Bereit für Tag ${st + 1}?` : `Bereit für Tag 1?`;
  view.innerHTML = `<div class="stack">
  <div class="hello"><div style="display:flex;flex-direction:column;gap:2px"><span class="muted small" style="font-weight:800">${greeting()}, ${esc(S.name)}!</span><h1>${headline}</h1></div>
    <a class="streak" href="#profil" aria-label="Tagesserie ${st} Tage, zum Profil">${ICON.flame}${st}</a></div>
  ${scopePicker()}
  <div class="card row" style="gap:16px">
    <div class="ring">${ringSvg(96, 11, pr.pct / 100)}<div class="v"><b>${pr.pct} %</b><span>sicher</span></div></div>
    <div class="stack" style="gap:6px"><h2>${esc(scopeLabel())}</h2><span class="muted small">${list.length} ${list.length === 1 ? 'Land' : 'Länder'}</span>
      <div class="chips" style="gap:6px"><span class="chip teal">${pr.sicher} sicher</span><span class="chip amber">${pr.gelernt} gelernt</span><span class="chip grey">${pr.neu} neu</span></div></div></div>
  ${nl && !nl.done ? `<div class="hero"><div class="row between"><span class="tiny" style="text-transform:uppercase;letter-spacing:.8px">Heute lernen</span><span class="tiny" style="background:rgba(6,42,36,.12);padding:4px 10px;border-radius:999px">Lektion ${nl.i + 1} von ${nl.items.length}</span></div>
    <div class="t">${esc(nl.it.title)}</div><a class="btn btn-dark" href="#lektion-${nl.p.id}-${nl.i}">Weiter lernen ${ICON.arrow}</a></div>`
    : `<div class="hero"><span class="tiny" style="text-transform:uppercase;letter-spacing:.8px">Heute lernen</span><div class="t">${nl && nl.done ? 'Lernpfad abgeschlossen – Respekt! Jetzt heißt es: üben, üben, üben.' : 'Starte mit einem Quiz'}</div><a class="btn btn-dark" href="#quiz">Zum Quiz ${ICON.arrow}</a></div>`}
  <div class="grid2">
    <button class="card tap" id="rev" ${due ? '' : 'aria-disabled="true"'} style="text-align:left"><div class="ico amber">${ICON.repeat}</div><span style="font-size:16px">Wiederholen</span><span class="muted small">${due ? `${due} ${due === 1 ? 'Frage ist' : 'Fragen sind'} fällig` : 'Gerade nichts fällig'}</span></button>
    <button class="card tap" id="quick" style="text-align:left"><div class="ico teal">${ICON.bolt}</div><span style="font-size:16px">Schnell-Quiz</span><span class="muted small">10 Fragen · ${esc(scopeLabel())}</span></button>
  </div>
  <div class="card row" style="gap:14px">
    <div class="ring">${ringSvg(64, 8, goalPct, 'var(--amber)')}<div class="v"><b style="font-size:16px">${Math.min(today.n, S.goal)}</b></div></div>
    <div class="stack" style="gap:4px;flex:1"><b>Tagesziel: ${S.goal} Fragen</b><span class="muted small">${today.xp} Punkte heute · Rang: ${rk.name}</span>
    ${rk.next ? `<div class="bar" style="height:8px" aria-label="Fortschritt zum nächsten Rang"><i style="width:${Math.round(rk.pct * 100)}%;background:var(--amber)"></i></div><span class="muted tiny">Noch ${rk.need} Punkte bis ${rk.next}</span>` : ''}</div></div>
  ${tc ? `<div class="warn"><span class="tiny">Mir ist etwas aufgefallen, ${esc(S.name)}</span><p>Du hast ${esc(tc.real.name)} schon ${tc.n}-mal für ${esc(tc.said.name)} gehalten. Schau dir die Unterschiede kurz an – das zahlt sich aus.</p><a class="btn btn-ghost" href="#land-${tc.real.id}">${esc(tc.real.name)} ansehen</a></div>` : ''}
  <a class="card tap" href="#karte" style="flex-direction:row;align-items:center"><div class="ico teal">${ICON.map}</div><div style="flex:1"><b>Häufigkeitskarte</b><div class="muted small">Wo landet man in GeoGuessr am häufigsten?</div></div>${ICON.chev}</a>
  </div>`;
  bindScope(vStart);
  $('#rev').onclick = () => { if (!due) return toast('Super – gerade ist nichts zu wiederholen.'); startQuiz({ mode: 'review', n: Math.min(due, 20), title: 'Wiederholen' }); };
  $('#quick').onclick = () => startQuiz({ mode: 'practice', n: 10, title: 'Schnell-Quiz' });
}

/* ---------- Lernpfade ---------- */
function pathFor(sc = S.scope) {
  if (sc.type === 'welt') return { id: 'welt_12_wochen', ...PATHS.welt_12_wochen };
  if (sc.type === 'kontinent') return PATHS['kontinent_' + sc.id] ? { id: 'kontinent_' + sc.id, ...PATHS['kontinent_' + sc.id] } : null;
  return { id: 'land_' + sc.id, title: `${BY[sc.id]?.name}: Schritt für Schritt`, land: sc.id };
}
function lessonsOf(pid) {
  if (pid === 'welt_12_wochen') return PATHS.welt_12_wochen.weeks.map(w => ({ type: 'week', title: `Woche ${w.week}: ${w.title}`, ...w }));
  if (pid.startsWith('kontinent_')) return PATHS[pid].lessons;
  if (pid.startsWith('land_')) {
    const id = pid.slice(5);
    return [{ type: 'countries', title: 'Steckbrief, Erkenner und Bilder', countries: [id] }, { type: 'quiz', title: `Länder-Quiz bis 90 % richtig`, quiz_scope: { country: id }, questions: 15 }];
  }
  return [];
}
function vLernen() {
  const p = pathFor(), items = p ? lessonsOf(p.id) : [];
  const firstOpen = items.findIndex((_, k) => !S.done[`${p.id}:${k}`]);
  view.innerHTML = `<div class="stack"><h1>Lernen</h1>${scopePicker()}
  ${p ? `<div class="stack" style="gap:10px"><div class="row between"><h2>${esc(p.title)}</h2><span class="chip">${items.filter((_, k) => S.done[`${p.id}:${k}`]).length}/${items.length}</span></div>
    ${p.daily_routine ? `<p class="muted small" style="margin:0">Tagesroutine (${esc(p.daily_minutes)} Min.): ${p.daily_routine.map(esc).join(' · ')}</p>` : ''}
    ${items.map((it, k) => `<a class="lesson ${S.done[`${p.id}:${k}`] ? 'done' : ''} ${k === firstOpen ? 'next' : ''}" href="#lektion-${p.id}-${k}"><span class="num">${S.done[`${p.id}:${k}`] ? ICON.check : k + 1}</span><span style="flex:1"><b>${esc(it.title)}</b><br><span class="muted small">${lessonSub(it)}</span></span>${ICON.chev}</a>`).join('')}</div>` : '<p class="muted">Für diesen Bereich gibt es noch keinen Lernpfad.</p>'}
  <h2 style="margin-top:8px">Bild-Lektionen · ${esc(scopeLabel())}</h2>
  <p class="muted small" style="margin:0">Alle Bilder und Vergleiche – nur für deinen gewählten Bereich.</p>
  <div class="grid2">${ATLAS_KINDS.map(k => `<a class="card tap atile" href="#atlas-${k}"><b>${esc(atlasIntro(k))}</b></a>`).join('')}</div>
  <h2 style="margin-top:8px">Alle Themen</h2><div class="list">${TOPICS.map(t => `<a href="#thema-${t.id}"><span class="ico teal" style="width:34px;height:34px">${ICON.book}</span><span style="flex:1">${esc(t.title)}<br><span class="sub">Kapitel ${esc(t.chapter)} · ${t.image_count || 0} Bilder</span></span>${ICON.chev}</a>`).join('')}</div></div>`;
  bindScope(vLernen);
}
function lessonSub(it) {
  if (it.type === 'week') return `${(it.topics || []).length} Themen${(it.focus_countries || []).length ? ` · ${it.focus_countries.length} Länder` : ''} · Quiz`;
  if (it.type === 'topics') return `${it.topics.length} Themen lesen`;
  if (it.type === 'countries') return `${it.countries.length} ${it.countries.length === 1 ? 'Land' : 'Länder'} durchwischen`;
  if (it.type === 'quiz') return `${it.questions || 30} Fragen · max. 10 % Fehler`;
  return '';
}
function countryCard(c) {
  const ims = ['car', 'bollard', 'pole', 'plate'].map(k => (c.imgs[k] || [])[0]).filter(Boolean).slice(0, 2);
  return `<div class="card stack" style="gap:12px">
    <div class="row">${imgTag(c.flag.image_small, 'Flagge ' + c.name, 'flag')}<div><h2>${esc(c.name)}</h2><span class="muted small">${esc(c.subregion)} · ${esc(c.frequency_label)}</span></div></div>
    <div class="chips"><span class="chip">Fahrseite: ${esc(c.driving_side)}</span><span class="chip">${esc(c.domain)}</span><span class="chip">${esc(c.cameras)}</span></div>
    <div class="stack" style="gap:8px">${(c.unique_clues_rated || []).slice(0, 4).map(u => `<div class="clue ${u.reliability}"><span class="tag ${u.reliability}">${esc(u.reliability)}</span>${esc(u.clue)}</div>`).join('')}</div>
    ${ims.length ? `<div class="gal">${ims.map(i => `<figure><button data-lb="${esc(i.url)}" data-cap="${esc(i.caption)}" aria-label="${esc(i.category_label)} vergrößern">${imgTag(i.url, i.category_label)}</button><figcaption>${esc(i.category_label)}</figcaption></figure>`).join('')}</div>` : ''}
    <a class="btn btn-ghost" href="#land-${c.id}">Ganze Länderseite</a></div>`;
}
function vLektion(arg) {
  const m = arg.match(/^(.*)-(\d+)$/); if (!m) return go('lernen');
  const pid = m[1], k = +m[2], items = lessonsOf(pid), it = items[k]; if (!it) return go('lernen');
  const doneKey = `${pid}:${k}`;
  let body = '', quizBtn = '';
  const topicLinks = ts => `<div class="list">${ts.map(id => TOPICS.find(t => t.id === id)).filter(Boolean).map(t => `<a href="#thema-${t.id}"><span class="ico teal" style="width:34px;height:34px">${ICON.book}</span><span style="flex:1">${esc(TOPIC_ATLAS[t.id] ? atlasIntro(TOPIC_ATLAS[t.id]) + ' · ' + scopeLabel() : t.title)}${TOPIC_ATLAS[t.id] ? '<br><span class="sub">mit Bildern</span>' : ''}</span>${ICON.chev}</a>`).join('')}</div>`;
  if (it.type === 'week') {
    body = `<h3>Themen</h3>${topicLinks(it.topics || [])}${(it.focus_countries || []).length ? `<h3>Länder dieser Woche</h3><div class="swipe" id="sw">${it.focus_countries.map(id => BY[id]).filter(Boolean).map(countryCard).join('')}</div>${swipeNav()}` : ''}`;
    quizBtn = `<button class="btn btn-primary" id="lq">Quiz zu Woche ${it.week}</button>`;
  } else if (it.type === 'topics') {
    body = topicLinks(it.topics); quizBtn = `<button class="btn btn-primary" id="lq">Quiz zu diesen Themen</button>`;
  } else if (it.type === 'countries') {
    body = `<div class="swipe" id="sw">${it.countries.map(id => BY[id]).filter(Boolean).map(countryCard).join('')}</div>${it.countries.length > 1 ? swipeNav() : ''}`;
    quizBtn = `<button class="btn btn-primary" id="lq">Kurzquiz zu ${it.countries.length === 1 ? esc(BY[it.countries[0]]?.name) : 'diesen Ländern'}</button>`;
    it.countries.forEach(id => S.seen[id] = true); save();
  } else if (it.type === 'quiz') {
    body = `<div class="card stack" style="gap:8px"><div class="ico teal">${ICON.trophy}</div><h2>${esc(it.title)}</h2><p class="muted" style="margin:0">${it.questions || 30} Fragen aus diesem Bereich. Bestanden mit höchstens ${Math.floor((it.questions || 30) * 0.1)} Fehlern – wie bei der Führerscheinprüfung.</p></div>`;
    quizBtn = `<button class="btn btn-primary" id="lq">Prüfung starten</button>`;
  }
  view.innerHTML = `<div class="stack"><div class="row between"><a class="icon-btn" href="#lernen" aria-label="Zurück">${ICON.back}</a><span class="chip">Lektion ${k + 1} von ${items.length}</span></div>
    <h1>${esc(it.title)}</h1>${body}${quizBtn}
    <button class="btn ${S.done[doneKey] ? 'btn-ghost' : 'btn-dark'}" id="done" style="${S.done[doneKey] ? '' : 'border:2px solid var(--line)'}">${S.done[doneKey] ? `${ICON.check} Erledigt` : 'Als erledigt markieren'}</button>
    ${items[k + 1] ? `<a class="btn btn-ghost" href="#lektion-${pid}-${k + 1}">Nächste Lektion ${ICON.arrow}</a>` : ''}</div>`;
  bindCommon();
  $('#done').onclick = () => { S.done[doneKey] = !S.done[doneKey]; save(); if (S.done[doneKey]) toast(`Lektion erledigt – gut gemacht, ${S.name}!`); vLektion(arg); };
  const lq = $('#lq');
  if (lq) lq.onclick = () => {
    const o = { mode: 'practice', title: it.title, lesson: doneKey };
    if (it.type === 'week') { o.groups = [...new Set((it.quiz_categories || []).map(c => CAT2GROUP[c]).filter(Boolean))]; if ((it.focus_countries || []).length) o.countries = it.focus_countries.map(id => BY[id]).filter(Boolean); o.n = 15; }
    if (it.type === 'topics') { o.groups = [...new Set(it.topics.flatMap(t => TOPIC2GROUP[t] || []))]; o.countries = scopeCountries(); o.n = 15; }
    if (it.type === 'countries') { o.countries = it.countries.map(id => BY[id]); o.n = it.countries.length === 1 ? 10 : 15; }
    if (it.type === 'quiz') { o.mode = 'exam'; o.n = it.questions || 30; o.countries = it.quiz_scope?.continent ? C.filter(c => c.continent === it.quiz_scope.continent) : it.quiz_scope?.country ? [BY[it.quiz_scope.country]] : scopeCountries(); }
    startQuiz(o);
  };
}
function swipeNav() { return `<div class="row between"><button class="icon-btn" data-sw="-1" aria-label="Vorheriges Land">${ICON.back}</button><span class="muted small">Wischen oder Pfeile</span><button class="icon-btn" data-sw="1" aria-label="Nächstes Land">${ICON.chev}</button></div>`; }
function bindCommon() {
  view.querySelectorAll('[data-lb]').forEach(b => b.onclick = () => lightbox(b.dataset.lb, b.dataset.cap));
  view.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const sw = $('#sw'); sw.scrollBy({ left: +b.dataset.sw * sw.clientWidth, behavior: 'smooth' }); });
}

/* ---------- Ansicht: Thema ---------- */
function vThema(id) {
  const t = TOPICS.find(x => x.id === id); if (!t) return go('lernen');
  const html = window.marked ? marked.parse(t.markdown || '') : `<pre style="white-space:pre-wrap">${esc(t.markdown)}</pre>`;
  const ak = TOPIC_ATLAS[t.id];
  const mdBlock = `<div class="md" id="md">${html}</div>`;
  view.innerHTML = `<div class="stack"><div class="row between"><button class="icon-btn" onclick="geoBack('lernen')" aria-label="Zurück">${ICON.back}</button><button class="icon-btn" id="rd" aria-label="Vorlesen">${ICON.speaker}</button></div>
    ${ak ? `<div><span class="chip teal">${esc(scopeLabel())}</span><h1 style="margin-top:8px">${esc(t.title.replace(/\s*\(.*\)$/, ''))}</h1></div>
      <div class="row" style="gap:8px"><button class="chip" id="hide" aria-pressed="false">Namen verdecken</button><span class="muted small">zum Selbsttest</span></div>
      <div class="stack atlas-wrap" id="aw" style="gap:14px">${atlasBody(ak)}</div>
      <details class="card more" ${S.scope.type === 'welt' ? '' : ''}><summary>Hintergrundwissen (Text, alle Länder weltweit)</summary>${mdBlock}</details>`
    : `<span class="chip" style="align-self:flex-start">Kapitel ${esc(t.chapter)}</span>${mdBlock}`}
    ${TOPIC2GROUP[t.id] ? `<button class="btn btn-primary" id="tq">Quiz zu diesem Thema</button>` : ''}</div>`;
  $('#md').querySelectorAll('img').forEach(i => { i.loading = 'lazy'; i.dataset.fb = i.alt || 'Bild'; i.onclick = () => lightbox(i.src, i.alt); });
  $('#md').querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  $('#rd').onclick = () => speak(($('#aw') || $('#md')).innerText.slice(0, 3000));
  bindCommon();
  if ($('#hide')) {
    $('#hide').onclick = e => { const on = $('#aw').classList.toggle('hidenames'); e.currentTarget.classList.toggle('sel', on); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Namen zeigen' : 'Namen verdecken'; };
    $('#aw').addEventListener('click', e => { if (!$('#aw').classList.contains('hidenames')) return; const f = e.target.closest('figure, .chip.ctry, .latin, .vs-side'); if (f && !f.classList.contains('shown')) { e.preventDefault(); e.stopPropagation(); f.classList.add('shown'); } }, true);
  }
  const tq = $('#tq'); if (tq) tq.onclick = () => startQuiz({ mode: 'practice', n: 15, groups: TOPIC2GROUP[t.id], title: t.title });
}

/* ---------- Quiz: Einstellungen ---------- */
let QSET = { n: 10, groups: Object.keys(GROUPS) };
function vQuiz() {
  const due = dueKeys(scopeCountries()).length;
  view.innerHTML = `<div class="stack"><h1>Quiz</h1>${scopePicker()}
    <div class="stack" style="gap:8px"><label class="lbl">Wie viele Fragen?</label><div class="chips">${[10, 20, 30].map(n => `<button class="chip ${QSET.n === n ? 'sel' : ''}" data-n="${n}">${n}</button>`).join('')}</div></div>
    <div class="stack" style="gap:8px"><div class="row between"><label class="lbl" style="margin:0">Was möchtest du üben?</label><button class="chip" id="all">${QSET.groups.length === Object.keys(GROUPS).length ? 'Keine' : 'Alle'}</button></div>
      <div class="chips">${Object.entries(GROUPS).map(([k, g]) => `<button class="chip ${QSET.groups.includes(k) ? 'sel' : ''}" data-g="${k}" aria-pressed="${QSET.groups.includes(k)}">${esc(g.label)}</button>`).join('')}</div></div>
    <button class="btn btn-primary" id="go" ${QSET.groups.length ? '' : 'disabled'}>Quiz starten · ${esc(scopeLabel())}</button>
    <button class="btn btn-ghost" id="rv">${ICON.repeat} Wiederholen (${due} fällig)</button>
    <button class="btn btn-ghost" id="ex">${ICON.trophy} Prüfungssimulation · 30 Fragen, max. 3 Fehler</button>
    <div class="card stack" style="gap:6px"><b>So funktioniert die Lernkartei</b><p class="muted small" style="margin:0">Jede Frage wandert durch 5 Fächer. Richtig → ein Fach weiter, du siehst sie seltener wieder. Falsch → zurück in Fach 1, sie kommt bald wieder. So bleibt das Wissen dauerhaft hängen.</p></div></div>`;
  bindScope(vQuiz);
  view.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { QSET.n = +b.dataset.n; vQuiz(); });
  view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = b.dataset.g; QSET.groups = QSET.groups.includes(g) ? QSET.groups.filter(x => x !== g) : [...QSET.groups, g]; vQuiz(); });
  $('#all').onclick = () => { QSET.groups = QSET.groups.length === Object.keys(GROUPS).length ? [] : Object.keys(GROUPS); vQuiz(); };
  $('#go').onclick = () => startQuiz({ mode: 'practice', n: QSET.n, groups: QSET.groups, title: 'Übung' });
  $('#rv').onclick = () => { if (!due) return toast('Gerade ist nichts fällig – starte ein normales Quiz.'); startQuiz({ mode: 'review', n: Math.min(due, QSET.n), title: 'Wiederholen' }); };
  $('#ex').onclick = () => startQuiz({ mode: 'exam', n: 30, title: 'Prüfung · ' + scopeLabel() });
}

/* ---------- Quiz: Ablauf ---------- */
function startQuiz(o) {
  if (S.voice && 'speechSynthesis' in window) { try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch {} }
  const countries = o.countries || scopeCountries();
  let groups = (o.groups && o.groups.length ? o.groups : Object.keys(GROUPS));
  POOL = poolFor(countries);
  SESSION = { ...o, countries, groups, i: 0, right: 0, xp: 0, combo: 0, maxCombo: 0, used: new Set(), wrong: [], byGroup: {}, queue: o.mode === 'review' ? shuffle(dueKeys(countries)).slice(0, o.n) : null };
  SESSION.n = SESSION.queue ? SESSION.queue.length : o.n;
  SESSION.q = makeQ();
  if (!SESSION.q) { toast('Für diese Auswahl gibt es leider keine Fragen.'); SESSION = null; return; }
  go('spiel');
}
function makeQ() {
  const s = SESSION;
  if (s.queue) { while (s.queue.length) { const q = build(s.queue.shift()); if (q) return q; } return null; }
  return nextQuestion(s);
}
function vSpiel() {
  const s = SESSION; if (!s || !s.q) return go('quiz');
  const q = s.q, cn = q.country && BY[q.country];
  const pct = s.i / s.n * 100;
  const optHtml = q.imgOpts
    ? `<div class="opts imgs">${q.options.map(o => `<button class="opt imgopt" data-o="${o.id}" aria-label="Antwort ${o.id.toUpperCase()}">${imgTag(o.image, 'Antwort ' + o.id.toUpperCase())}<span class="row"><span class="k">${o.id.toUpperCase()}</span><span class="otext" hidden>${esc(o.text)}</span></span></button>`).join('')}</div>`
    : `<div class="opts">${q.options.map(o => `<button class="opt" data-o="${o.id}"><span class="k">${q.multi ? '' : o.id.toUpperCase()}</span><span>${esc(o.text)}</span><span class="note"></span></button>`).join('')}</div>`;
  view.innerHTML = `<div class="stack" style="gap:14px">
    <div class="qtop"><button class="icon-btn" id="quit" aria-label="Quiz beenden">${ICON.close}</button><div class="bar"><i style="width:${pct}%"></i></div><span class="muted tiny">${s.i + 1}/${s.n}</span></div>
    <div class="row between"><div class="chips"><span class="chip">${esc(GROUPS[q.group]?.label || '')}</span>${s.mode === 'exam' ? '<span class="chip amber">Prüfung</span>' : s.mode === 'review' ? '<span class="chip amber">Wiederholung</span>' : ''}</div>
      <div class="row" style="gap:8px">${s.combo >= 3 ? `<span class="combo">${ICON.bolt.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} ${s.combo}er-Serie</span>` : ''}<button class="icon-btn ${S.voice ? 'on' : ''}" id="spk" aria-label="Frage vorlesen">${ICON.speaker}</button></div></div>
    ${q.image ? `<button class="qimg ${/\.svg/i.test(q.image) ? 'svg' : ''}" data-lb="${esc(q.image)}" data-cap="${esc(q.imageCap || '')}" aria-label="Bild vergrößern">${imgTag(q.image, q.imageCap || 'Bild zur Frage')}</button>` : ''}
    <h1 class="qtext">${esc(q.text)}</h1>
    ${q.multi ? '<p class="muted small" style="margin:-6px 0 0">Mehrere Antworten möglich – kreuze alle richtigen an.</p>' : ''}
    ${optHtml}
    ${q.multi ? '<button class="btn btn-primary" id="chk" disabled>Antwort prüfen</button>' : ''}
    <div style="height:180px" aria-hidden="true"></div></div>`;
  bindCommon();
  $('#quit').onclick = () => { if (s.i === 0 || window.__quitOk) { window.__quitOk = false; SESSION = null; go('start'); } else { window.__quitOk = true; toast('Nochmal tippen, um das Quiz zu beenden.'); setTimeout(() => window.__quitOk = false, 2500); } };
  const readQ = () => speak(q.text + '. ' + (q.imgOpts ? '' : q.options.map(o => `${q.multi ? '' : o.id.toUpperCase() + ': '}${o.text}`).join('. ')));
  $('#spk').onclick = readQ;
  if (S.voice) setTimeout(readQ, 250);
  const picked = new Set();
  view.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    if (s.answered) return;
    if (q.multi) { const id = b.dataset.o; picked.has(id) ? picked.delete(id) : picked.add(id); b.classList.toggle('picked'); b.querySelector('.k').innerHTML = picked.has(id) ? ICON.check : ''; $('#chk').disabled = !picked.size; return; }
    answer([b.dataset.o]);
  });
  if (q.multi) $('#chk').onclick = () => answer([...picked]);
}
function answer(ids) {
  const s = SESSION, q = s.q; s.answered = true; stopSpeak();
  const ok = ids.length === q.correct.length && ids.every(x => q.correct.includes(x));
  touchDay();
  // Punkte, Serie, Statistik
  if (ok) { s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo); s.right++; const pts = s.combo >= 5 ? 20 : 10; s.xp += pts; S.xp += pts; S.day.xp += pts; }
  else { s.combo = 0; s.wrong.push(q); }
  S.day.n++; S.days[S.day.d] = (S.days[S.day.d] || 0) + 1;
  (s.byGroup[q.group] ||= { r: 0, n: 0 }).n++; if (ok) s.byGroup[q.group].r++;
  const cs = (S.cat[q.group] ||= { r: 0, n: 0 }); cs.n++; if (ok) cs.r++;
  if (q.country) { (S.cs[q.country] ||= []).push(ok ? 1 : 0); if (S.cs[q.country].length > 30) S.cs[q.country] = S.cs[q.country].slice(-30); }
  const pickedOpt = q.options.find(o => o.id === ids[0]);
  if (!ok && q.country && pickedOpt?.country && pickedOpt.country !== q.country) S.conf[`${q.country}>${pickedOpt.country}`] = (S.conf[`${q.country}>${pickedOpt.country}`] || 0) + 1;
  lt(q.key, ok);
  if (S.day.n === S.goal) setTimeout(() => toast(`Tagesziel geschafft, ${S.name}! Tag ${S.streak.n} ist gesichert.`), 400);
  save();
  // Antworten einfärben
  const chk = $('#chk'); if (chk) chk.hidden = true;
  view.querySelectorAll('[data-o]').forEach(b => {
    const id = b.dataset.o, right = q.correct.includes(id), chosen = ids.includes(id);
    b.classList.remove('picked');
    if (right) { b.classList.add('right'); b.querySelector('.k').innerHTML = ICON.check; const n = b.querySelector('.note'); if (n) n.textContent = 'Richtig'; }
    else if (chosen) { b.classList.add('wrong'); b.querySelector('.k').innerHTML = ICON.close; const n = b.querySelector('.note'); if (n) n.textContent = 'Deine Antwort'; }
    else b.classList.add('done');
    const t = b.querySelector('.otext'); if (t) t.hidden = false;
  });
  // Erklärung + Verwechslungstipp
  let exp = q.explanation || '';
  const c = q.country && BY[q.country];
  if (!ok && c && pickedOpt?.country) { const cf = (c.confusions || []).find(x => (x.with_countries || []).includes(pickedOpt.country)); if (cf) exp += ` Unterschied zu ${BY[pickedOpt.country]?.name}: ${cf.how_to_tell}.`; }
  const rightTxt = q.options.filter(o => q.correct.includes(o.id)).map(o => o.text).join(', ');
  const praise = s.combo >= 5 ? `${s.combo} richtig in Folge – doppelte Punkte!` : pick(['Richtig!', 'Stark!', 'Genau!', `Sehr gut, ${S.name}!`, 'Volltreffer!']);
  const sh = document.createElement('div');
  sh.className = 'sheet ' + (ok ? 'ok' : 'bad');
  sh.innerHTML = `<div class="h">${ok ? esc(praise) : `Knapp daneben – richtig ist ${esc(rightTxt)}`}</div><p>${bold(exp)}</p>
    <div class="row" style="gap:10px">${c ? `<a class="btn ${ok ? 'btn-ghost' : 'btn-ghost'}" style="flex:1;background:transparent" href="#land-${c.id}" id="see">Land ansehen</a>` : q.topic ? `<a class="btn btn-ghost" style="flex:1;background:transparent" href="#thema-${q.topic}">Thema lernen</a>` : ''}
    <button class="btn ${ok ? 'btn-primary' : 'btn-orange'}" style="flex:1.3" id="nx">${s.i + 1 >= s.n ? 'Ergebnis' : 'Weiter'}</button></div>`;
  document.body.appendChild(sh);
  if (S.voice) speak((ok ? praise : 'Richtig ist ' + rightTxt) + '. ' + exp);
  $('#nx').focus();
  $('#nx').onclick = () => { sh.remove(); s.i++; s.answered = false; if (s.i >= s.n || !(s.q = makeQ())) return finish(); vSpiel(); window.scrollTo(0, 0); };
  const see = $('#see'); if (see) see.onclick = () => { SESSION = null; };
}
function finish() {
  const s = SESSION; stopSpeak();
  const total = s.i, pct = total ? Math.round(s.right / total * 100) : 0, errors = total - s.right;
  const passed = s.mode === 'exam' ? errors <= Math.floor(s.n * 0.1) : null;
  if (s.lesson && (s.mode !== 'exam' || passed) && pct >= 80) { S.done[s.lesson] = true; save(); }
  const msg = pct === 100 ? `Perfekt, ${S.name}! Alles richtig.` : pct >= 80 ? `Richtig stark, ${S.name}!` : pct >= 50 ? `Gut gemacht, ${S.name} – da geht noch was.` : `Dranbleiben, ${S.name}! Die Fehler kommen in die Wiederholung.`;
  view.innerHTML = `<div class="stack" style="text-align:center;align-items:center;padding-top:20px">
    <div class="globe">${ICON.trophy}</div><h1>${s.mode === 'exam' ? (passed ? 'Prüfung bestanden!' : 'Noch nicht bestanden') : esc(msg)}</h1>
    ${s.mode === 'exam' ? `<p class="muted" style="margin:0">${errors} ${errors === 1 ? 'Fehler' : 'Fehler'} – erlaubt sind höchstens ${Math.floor(s.n * 0.1)}.</p>` : ''}
    <div class="big">${s.right}/${total}</div>
    <div class="grid3" style="width:100%"><div class="fact"><span>Punkte</span><b>+${s.xp}</b></div><div class="fact"><span>Beste Serie</span><b>${s.maxCombo}</b></div><div class="fact"><span>Tagesserie</span><b>${S.streak.n} ${S.streak.n === 1 ? 'Tag' : 'Tage'}</b></div></div>
    <div class="card stack" style="width:100%;text-align:left;gap:10px"><b>Nach Kategorie</b>${Object.entries(s.byGroup).map(([g, v]) => `<div><div class="row between small"><span>${esc(GROUPS[g]?.label || g)}</span><span class="muted">${v.r}/${v.n}</span></div><div class="bar" style="height:8px;margin-top:4px"><i style="width:${v.r / v.n * 100}%;${v.r / v.n < .6 ? 'background:var(--orange)' : ''}"></i></div></div>`).join('')}</div>
    ${s.wrong.length ? `<div class="card stack" style="width:100%;text-align:left;gap:8px"><b>Deine Fehler</b>${s.wrong.map(q => `<div class="small"><span class="muted">${esc(q.text)}</span><br>→ ${esc(q.options.filter(o => q.correct.includes(o.id)).map(o => o.text).join(', '))}</div>`).join('')}</div>` : ''}
    <button class="btn btn-primary" style="width:100%" id="again">Noch eine Runde</button><a class="btn btn-ghost" style="width:100%" href="#start">Zur Startseite</a></div>`;
  const o = { mode: s.mode === 'review' ? 'practice' : s.mode, n: s.n, groups: s.groups, countries: s.countries, title: s.title, lesson: s.lesson };
  $('#again').onclick = () => startQuiz(o);
  SESSION = null;
  window.scrollTo(0, 0);
}

/* ---------- Ansicht: Nachschlagen ---------- */
let F = { q: '', cont: '', side: '', freq: '' };
function vSuche() {
  view.innerHTML = `<div class="stack"><h1>Nachschlagen</h1>
    <input type="search" id="q" placeholder="Land, Hinweis, Bier, Domain …" value="${esc(F.q)}" aria-label="Suchen">
    <div class="grid3"><select id="fc" aria-label="Kontinent"><option value="">Alle Kontinente</option>${CONT.map(c => `<option value="${c.id}" ${F.cont === c.id ? 'selected' : ''}>${esc(c.name.split(',')[0])}</option>`).join('')}</select>
    <select id="fs" aria-label="Fahrseite"><option value="">Fahrseite</option><option value="links" ${F.side === 'links' ? 'selected' : ''}>links</option><option value="rechts" ${F.side === 'rechts' ? 'selected' : ''}>rechts</option></select>
    <select id="ff" aria-label="Häufigkeit"><option value="">Häufigkeit</option><option value="3" ${F.freq === '3' ? 'selected' : ''}>sehr häufig</option><option value="2" ${F.freq === '2' ? 'selected' : ''}>mittel</option><option value="1" ${F.freq === '1' ? 'selected' : ''}>selten</option></select></div>
    <a class="card tap" href="#karte" style="flex-direction:row;align-items:center"><div class="ico teal">${ICON.map}</div><b style="flex:1">Häufigkeitskarte</b>${ICON.chev}</a>
    <div id="res" class="list"></div></div>`;
  const draw = () => {
    const t = F.q.toLowerCase().trim();
    const res = C.filter(c => (!F.cont || c.continent === F.cont) && (!F.side || c.driving_side === F.side) && (!F.freq || String(c.frequency) === F.freq) &&
      (!t || [c.name, c.name_en, c.capital, c.domain, c.phone_code, ...(c.unique_clues || []), ...(c.beer || []), ...(c.gas_stations || []), c.languages].join(' ').toLowerCase().includes(t)))
      .sort((a, b) => b.frequency - a.frequency || a.name.localeCompare(b.name, 'de'));
    const topicHits = t ? TOPICS.filter(x => x.title.toLowerCase().includes(t)) : [];
    $('#res').innerHTML = `<span class="muted small">${res.length} ${res.length === 1 ? 'Land' : 'Länder'}</span>` + res.map(c => {
      const hit = t && ![c.name, c.name_en].join(' ').toLowerCase().includes(t) ? [...(c.unique_clues || []), ...(c.beer || [])].find(x => x.toLowerCase().includes(t)) : '';
      return `<a href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<span style="flex:1">${esc(c.name)}<br><span class="sub">${hit ? 'Treffer: ' + esc(hit) : `${esc(c.subregion)} · ${esc(c.frequency_label)} · ${esc(c.driving_side)}`}</span></span><span class="dot ${status(c.id)}" title="${STATUS_LABEL[status(c.id)]}"></span></a>`;
    }).join('') + (topicHits.length ? `<h3 style="margin-top:8px">Themen</h3>` + topicHits.map(x => `<a href="#thema-${x.id}"><span class="ico teal" style="width:34px;height:34px">${ICON.book}</span><span style="flex:1">${esc(x.title)}</span></a>`).join('') : '');
  };
  draw();
  $('#q').oninput = e => { F.q = e.target.value; draw(); };
  $('#fc').onchange = e => { F.cont = e.target.value; draw(); };
  $('#fs').onchange = e => { F.side = e.target.value; draw(); };
  $('#ff').onchange = e => { F.freq = e.target.value; draw(); };
}

/* ---------- Ansicht: Länderseite ---------- */
const IMG_ORDER = ['car', 'follow_car', 'bollard', 'pole', 'plate', 'stop', 'chevron', 'direction', 'flag'];
function vLand(id, tab = 'steckbrief') {
  const c = BY[id]; if (!c) return go('suche');
  S.seen[id] = true; save();
  const st = status(id), h = S.cs[id] || [], last = h.slice(-10);
  const tabs = [['steckbrief', 'Steckbrief'], ['bilder', `Bilder (${c.images.length})`], ['hinweise', 'Hinweise'], ['verwechslung', 'Verwechslungen'], ['live', 'Live']];
  let body = '';
  if (tab === 'steckbrief') body = `
    <div class="facts"><div class="fact"><span>Fahrseite</span><b>${esc(c.driving_side)}</b></div><div class="fact"><span>Domain</span><b>${esc(c.domain)}</b></div><div class="fact"><span>Kamera</span><b>${esc(c.cameras || '–')}</b></div>
    <div class="fact"><span>Vorwahl</span><b>${esc(c.phone_code)}</b></div><div class="fact w2"><span>Sprache</span><b>${esc(c.languages)}</b></div>
    <div class="fact w2"><span>Hauptstadt</span><b>${esc(c.capital)}</b></div><div class="fact"><span>Währung</span><b>${esc((c.currency || '').replace(/\s*\(.*\)/, ''))}</b></div></div>
    ${c.landscape ? `<div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">Landschaft</span><span>${esc(c.landscape)}</span></div>` : ''}
    ${(c.scripts || []).length ? `<div class="card stack" style="gap:6px"><span class="muted tiny" style="text-transform:uppercase">Schrift</span>${c.scripts.map(s => `<div><b>${esc(s.script)}</b>${s.example ? ` · <span style="font-size:18px">${esc(s.example)}</span>` : ''}<br><span class="muted small">${esc(s.how_to_recognize)}</span></div>`).join('')}</div>` : ''}
    ${(c.license_plate_notes || []).length ? `<div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">Kennzeichen</span>${c.license_plate_notes.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    ${(c.beer || []).length || (c.gas_stations || []).length ? `<div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">Bier & Tankstellen</span><span>${esc([...(c.beer || []), ...(c.gas_stations || [])].join(', '))}</span></div>` : ''}
    <div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">Flagge</span><div class="row">${imgTag(c.flag.image, 'Flagge ' + c.name, 'flag')}<span class="small">${esc(c.flag.description)}</span></div></div>`;
  if (tab === 'bilder') body = IMG_ORDER.filter(k => c.imgs[k]).map(k => `<h3>${esc(c.imgs[k][0].category_label)}</h3><div class="gal">${c.imgs[k].map(i => `<figure><button data-lb="${esc(i.url)}" data-cap="${esc(i.caption)}" aria-label="${esc(i.category_label)} vergrößern">${imgTag(i.url, i.caption, '', i.category_label)}</button></figure>`).join('')}</div>`).join('') || '<p class="muted">Für dieses Land gibt es noch keine Bilder.</p>';
  if (tab === 'hinweise') body = `<h3>Sofort-Erkenner</h3><div class="stack" style="gap:8px">${(c.unique_clues_rated || []).slice().sort((a, b) => ['eindeutig', 'stark', 'hinweis'].indexOf(a.reliability) - ['eindeutig', 'stark', 'hinweis'].indexOf(b.reliability)).map(u => `<div class="clue ${u.reliability}"><span class="tag ${u.reliability}">${esc(u.reliability)}</span>${esc(u.clue)}</div>`).join('') || '<p class="muted">Keine besonderen Erkenner bekannt.</p>'}</div>
    ${[['Google-Auto', c.meta?.google_car], ['Poller', c.meta?.bollard], ['Strommast', c.meta?.pole]].filter(x => x[1]).map(([l, t]) => `<div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">${l}</span><span>${bold(t)}</span></div>`).join('')}
    ${c.profile_hints ? `<div class="card stack" style="gap:4px"><span class="muted tiny" style="text-transform:uppercase">Kurz gemerkt</span><span>${bold(c.profile_hints)}</span></div>` : ''}
    <div class="warn"><span class="tiny">Gut zu wissen</span><p>Metas (Auto, Kamera) können sich ändern, sobald Google neu aufnimmt.</p></div>`;
  if (tab === 'verwechslung') body = (c.confusions || []).length ? c.confusions.map(cf => `<div class="warn"><span class="tiny">Verwechslungsgefahr</span>
    <div class="row" style="flex-wrap:wrap">${cf.with_countries.map(x => BY[x]).filter(Boolean).map(o => `<a class="chip" style="min-height:40px;font-size:14px;text-decoration:none" href="#land-${o.id}">${imgTag(o.flag.image_small, '', 'flag sm', o.flag.emoji)} ${esc(o.name)}</a>`).join('')}</div><p>${esc(cf.how_to_tell)}</p></div>`).join('') : '<p class="muted">Keine typischen Verwechslungen bekannt.</p>';
  if (tab === 'live') body = `<p class="muted" style="margin:0">Öffne einen echten Ort in Street View und schau dich zwei Minuten um: Welche Erkenner findest du?</p>
    ${(c.live_examples || []).map(l => `<a class="card tap" href="${esc(l.street_view_url)}" target="_blank" rel="noopener" style="flex-direction:row;align-items:center"><div class="ico teal">${ICON.globe}</div><div style="flex:1"><b>${esc(l.title)}</b><div class="muted small">${esc(l.city)}</div></div>${ICON.ext}</a>`).join('')}
    <div class="list">${c.links?.plonkit ? `<a href="${esc(c.links.plonkit)}" target="_blank" rel="noopener"><span style="flex:1">Plonk-It-Guide (englisch)</span>${ICON.ext}</a>` : ''}${c.links?.wikipedia ? `<a href="${esc(c.links.wikipedia)}" target="_blank" rel="noopener"><span style="flex:1">Wikipedia</span>${ICON.ext}</a>` : ''}${c.links?.google_maps ? `<a href="${esc(c.links.google_maps)}" target="_blank" rel="noopener"><span style="flex:1">Google Maps</span>${ICON.ext}</a>` : ''}</div>`;
  view.innerHTML = `<div class="stack">
    <div class="row between"><button class="icon-btn" onclick="geoBack('suche')" aria-label="Zurück">${ICON.back}</button><span class="chip ${st === 'sicher' ? 'teal' : st === 'gelernt' ? 'amber' : 'grey'}">${STATUS_LABEL[st]}${last.length ? ` · ${last.filter(Boolean).length}/${last.length} richtig` : ''}</span></div>
    <div class="row" style="gap:14px">${imgTag(c.flag.image, 'Flagge ' + c.name, 'flag', c.flag.emoji)}<div><h1 style="font-size:32px">${esc(c.name)}</h1><span class="muted small">${esc(c.subregion)} · ${esc(c.frequency_label)}</span></div><button class="icon-btn" id="rd" aria-label="Vorlesen" style="margin-left:auto">${ICON.speaker}</button></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'sel' : ''}" data-tab="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="stack" style="gap:12px">${body}</div>
    <a class="btn btn-primary" href="${esc(c.live_examples?.[0]?.street_view_url || c.links?.google_maps || '#')}" target="_blank" rel="noopener">${ICON.globe} Live in Street View ansehen</a>
    <button class="btn btn-ghost" id="kq">Kurzquiz zu ${esc(c.name)}</button></div>`;
  bindCommon();
  view.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { vLand(id, b.dataset.tab); });
  $('#kq').onclick = () => startQuiz({ mode: 'practice', n: 10, countries: [c], title: c.name });
  $('#rd').onclick = () => speak(`${c.name}. ${c.driving_side === 'links' ? 'Linksverkehr' : 'Rechtsverkehr'}. ${clueLine(c)} ${(c.confusions || []).map(x => 'Verwechslung: ' + x.how_to_tell).join('. ')}`);
}

/* ---------- Bild-Lektionen (Atlas): Bilder & Vergleiche für den gewählten Bereich ---------- */
const commons = name => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=900`;
const commonsPage = name => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replace(/ /g, '_'))}`;
const EUROPE_IDS = () => C.filter(c => c.continent === 'europa').map(c => c.id);

// Straßenmarkierungen (aus der Wissensdatenbank, Kapitel 9)
const LINES = [
  { t: 'Gelbe Mittellinie, weiße Ränder', center: '#F2C230', edge: '#F2F2F2', dash: true,
    c: ['us', 'ca', 'mx', 'gt', 'pa', 'cr', 'do', 'pr', 'br', 'ar', 'cl', 'co', 'pe', 'ec', 'bo', 'uy', 'py', 'no', 'fi', 'kr', 'tw', 'th', 'mn'],
    note: 'Ganz Amerika. In Europa nur Norwegen (lange, gelb-orange Striche) und teilweise Finnland. In Asien: Südkorea, Taiwan, Thailand, teils Mongolei.' },
  { t: 'Weiße Mittellinie, weiße Ränder', center: '#F2F2F2', edge: '#F2F2F2', dash: true,
    c: () => [...EUROPE_IDS().filter(x => !['no', 'ie'].includes(x)), 'ru', 'tr', 'jp', 'au', 'nz'],
    note: 'Fast ganz Europa, Russland, Türkei, Japan, Australien, Neuseeland. In Japan heißt eine gelbe/orange durchgezogene Mittellinie: Überholverbot.' },
  { t: 'Weiße Mittellinie, gelbe Ränder', center: '#F2F2F2', edge: '#F2C230', dash: true, edgeDash: false,
    c: ['za', 'ls', 'sz', 'bw', 'na', 'ie', 'hk'],
    note: 'Südafrika und Nachbarn (Lesotho, Eswatini, Botswana, Namibia). In Europa nur Irland (gelbe Randlinie, oft gestrichelt). Dazu Hongkong.' },
  { t: 'Doppelte gelbe Linie am Bordstein', center: '#F2F2F2', edge: '#F2C230', dash: true, doubleEdge: true,
    c: ['gb'], note: 'Parkverbot – typisch für Großbritannien.' },
  { t: 'Kurze, eng getaktete Striche', center: '#F2F2F2', edge: '#F2F2F2', dash: true, shortDash: true,
    c: ['gb', 'ie', 'fr', 'nl', 'be'], note: 'Sehr kurze Striche mit kleinen Lücken (Mitte oder Rand): UK, Irland, Frankreich (Seitenlinien), Niederlande, Belgien.' },
  { t: 'Gar keine Markierung', none: true, c: [], note: 'Nebenstraßen überall; besonders häufig in Afrika, Südostasien und Lateinamerika. Allein kein Hinweis!' }
];
// Warnschild-Formen (Kapitel 12.1)
const WARN = [
  { t: 'Dreieck, weißer Grund', shape: 'tri', fill: '#FFFFFF', c: ['de', 'fr', 'it', 'es', 'at', 'ch', 'nl', 'be', 'gb'] },
  { t: 'Dreieck, gelber Grund', shape: 'tri', fill: '#F7C600', c: ['se', 'no', 'fi', 'is', 'pl', 'hr', 'mk', 'rs'] },
  { t: 'Gelbe Raute', shape: 'dia', fill: '#F7C600', c: ['us', 'ca', 'mx', 'gt', 'pa', 'cr', 'do', 'pr', 'br', 'ar', 'cl', 'co', 'pe', 'ec', 'bo', 'uy', 'py', 'au', 'nz', 'jp', 'th', 'my', 'id', 'ph', 'tw', 'ie'] }
];
// Vegetation & Landschaft (Kapitel 13) mit Fotos von Wikimedia Commons
const VEG = [
  { t: 'Rote Erde', c: ['br', 'py', 'ke', 'ug', 'rw', 'gh', 'ng', 'kh', 'la', 'au', 'mg'], img: ['Red dirt road Uganda.jpg'], note: 'Leuchtend rote Böden und Pisten.' },
  { t: 'Eukalyptus', c: ['au', 'za', 'pt', 'es', 'br', 'uy', 'ke', 'rw'], img: ['2026-09-12 Road through the eucalyptus, Serra da Boa Viagem.jpg'], note: 'Heimisch in Australien, gepflanzt in Südafrika, Portugal, Galicien, Brasilien, Uruguay, Kenia, Ruanda. Hohe, schlanke Stämme mit abblätternder Rinde.' },
  { t: 'Birken + Nadelwald', c: ['se', 'no', 'fi', 'ee', 'lv', 'lt', 'ru', 'ca', 'us'], img: ['Birch trees in Finland.JPG', 'Forest and unpaved road in Savukoski.jpg'], note: 'Skandinavien, Baltikum, Russland, Kanada, Norden der USA.' },
  { t: 'Reisfelder', c: ['in', 'bd', 'lk', 'th', 'my', 'id', 'ph', 'vn', 'kh', 'la', 'jp', 'mg'], img: ['Chiang mai province road 1263.jpg', 'Rice fields Chiang Mai.jpg'], note: 'Süd- und Südostasien, Japan, Madagaskar.' },
  { t: 'Palmen, flach, Linksverkehr', c: ['in', 'bd', 'lk', 'th', 'my', 'id'], note: 'Indien, Bangladesch, Sri Lanka, Thailand, Malaysia, Indonesien.' },
  { t: 'Steppe', c: ['mn', 'kz', 'kg', 'ru', 'ar'], img: ['Mongolia steppe.JPG', 'Mongolian Highway (20622061231).jpg'], note: 'Weites, baumloses Grasland: Mongolei, Kasachstan, Kirgisistan, Südrussland, Patagonien.' },
  { t: 'Wüste', c: ['ae', 'qa', 'om', 'jo', 'il', 'cl', 'pe', 'us', 'mx', 'au', 'na', 'bw', 'tn'], note: 'Arabische Halbinsel, Jordanien, Südisrael, Atacama, Peru-Küste, SW-USA, N-Mexiko, Australien, Namibia, Kalahari, Südtunesien.' },
  { t: 'Tundra / arktisch', c: ['gl', 'is', 'no', 'ca', 'us', 'ru'], note: 'Grönland, Island, Nordnorwegen, Nordkanada, Alaska, Nordrussland.' },
  { t: 'Pampa', c: ['ar', 'uy'], note: 'Flach, endlos, Gras – Argentinien und Uruguay.' },
  { t: 'Kakteen + gelbe Mittellinie', c: ['mx', 'us'], note: 'Mexiko und Südwesten der USA.' },
  { t: 'Araukarien (Schmuckkiefern)', c: ['br', 'cl'], note: 'Südbrasilien und Chile.' },
  { t: 'Fjorde', c: ['no', 'fo', 'is', 'nz', 'cl'], note: 'Norwegen (mit gelber Mittellinie!), Färöer, Island, Südinsel Neuseeland, Südchile.' },
  { t: 'Hochgebirge mit Gebetsfahnen', c: ['bt'], note: 'Eindeutig Bhutan.' },
  { t: 'Kahles Hochland mit Rundhütten', c: ['ls'], note: 'Rondavels – typisch Lesotho.' },
  { t: 'Weinterrassen im Kaukasus', c: ['ge'], note: 'Georgien.' },
  { t: 'Vulkane + Tropen + Französisch', c: ['re'], note: 'Réunion.' }
];
// Schriften: Beispiele, Erkennungsmerkmale, Vergleichsgruppen
const SCRIPTS = {
  'Kyrillisch': { samples: [['ru', 'Москва', 'улица'], ['ua', 'Київ', 'вулиця'], ['bg', 'София', 'път'], ['rs', 'Београд', 'улица'], ['mk', 'Скопје', 'улица'], ['me', 'Подгорица', 'улица'], ['ba', 'Бањалука', 'улица'], ['kz', 'Алматы', 'көшесі'], ['kg', 'Бишкек', 'көчөсү'], ['mn', 'Улаанбаатар', 'гудамж']],
    letters: { ru: 'ы, э – kein і/ї', ua: 'і, ї, є, ґ', bg: 'ъ mitten im Wort, щ', rs: 'ђ, ћ, џ, љ, њ, ј (oft auch Latein)', mk: 'ѓ, ќ, ѕ, љ, њ, ј', me: 'meist Latein, selten Kyrillisch', ba: 'Kyrillisch v. a. in der Republika Srpska', kz: 'ә, ғ, қ, ң, ө, ұ, ү, һ, і', kg: 'ң, ө, ү', mn: 'ө, ү – sehr lange Wörter' },
    how: 'Achte auf die Sonderbuchstaben – sie verraten das Land.', photos: ['Street sign in cyrillic Skopje Samoilova.jpg', 'Вулиці Львова (транслітерація).jpg'] },
  'Griechisch': { samples: [['gr', 'Αθήνα', 'ΟΔΟΣ'], ['cy', 'Λευκωσία', 'ΟΔΟΣ']], how: 'Σ, Ω, Λ, Δ, Π – kein „и“ oder „ж“ wie im Kyrillischen. Zypern = Linksverkehr.' },
  'Georgisch': { samples: [['ge', 'თბილისი', 'ქუჩა']], how: 'Runde, geschwungene Buchstaben, keine Großbuchstaben, viele Schlaufen nach unten.', photos: ['Old bilingual street sign in Tbilisi.jpg', 'Egnate Ninoshvili street.jpg'] },
  'Japanisch': { samples: [['jp', '東京', '止まれ']], how: 'Mischung aus komplexen Kanji und einfachen Zeichen: runde Hiragana (の, と) und eckige Katakana (カ, タ).' },
  'Chinesisch (traditionell)': { samples: [['tw', '臺北', '停'], ['hk', '香港', '停'], ['mo', '澳門', 'Rua']], how: 'Nur komplexe Zeichen, keine runden Silbenzeichen. Hongkong: zweisprachig mit Englisch. Macau: mit Portugiesisch.' },
  'Koreanisch': { samples: [['kr', '서울', '정지']], how: 'Kreise (ㅇ), Quadrate und gerade Striche, zu Silbenblöcken zusammengesetzt.' },
  'Thai': { samples: [['th', 'กรุงเทพฯ', 'หยุด']], how: 'Kleine Kringel am Anfang vieler Buchstaben, Vokalzeichen über und unter der Zeile. Linksverkehr!' },
  'Laotisch': { samples: [['la', 'ວຽງຈັນ', 'ຢຸດ']], how: 'Ähnlich wie Thai, aber runder und schlichter, weniger Kringel. Rechtsverkehr!', photos: ['Village lao sign.jpg'] },
  'Khmer': { samples: [['kh', 'ភ្នំពេញ', 'ឈប់']], how: 'Sehr dicht, mit kleinen „Härchen“ oben und gestapelten Zeichen darunter. Rechtsverkehr.', photos: ['STOP in Cambodia.jpg'] },
  'Bengalisch': { samples: [['bd', 'ঢাকা', 'থামুন']], how: 'Durchgehende Kopflinie mit vielen dreieckigen Formen.' },
  'Devanagari': { samples: [['np', 'काठमाडौं', 'रोक्नुहोस्']], how: 'Gerade Kopflinie, viele senkrechte Striche – eckiger als Bengalisch. Nepal (und Hindi in Indien).' },
  'Tibetisch (Dzongkha)': { samples: [['bt', 'ཐིམ་ཕུ', 'འཛོང་ཁ']], how: 'Zeichen hängen an einer oberen Linie, Silben durch kleine Punkte (་) getrennt. Nur Bhutan.' },
  'Tamil': { samples: [['lk', 'கொழும்பு', 'நிறுத்து'], ['sg', 'சிங்கப்பூர்', '']], how: 'Rund und breit, viele Schlaufen, keine Kopflinie. Sri Lanka (Norden), Singapur, Südindien.' },
  'Singhalesisch': { samples: [['lk', 'කොළඹ', 'නවතින්න']], how: 'Sehr rund, „Blasen“ und Locken. Nur Sri Lanka.' },
  'Hebräisch': { samples: [['il', 'ירושלים', 'עצור']], how: 'Eckige, nicht verbundene Buchstaben, von rechts nach links.' },
  'Arabisch': { samples: [['jo', 'عمّان', 'قف'], ['ae', 'دبي', 'قف'], ['tn', 'تونس', 'قف']], how: 'Verbundene Schrift mit Punkten, von rechts nach links. Tunesien zusätzlich Französisch.' },
  'Mongolisch': { samples: [], how: 'Traditionelle, senkrechte Schrift – selten auf Schildern. Meist Kyrillisch mit ө und ү.' },
  'Vietnamesisch (lat.)': { samples: [['vn', 'Hà Nội', 'Đường']], how: 'Lateinisch, aber mit gestapelten Akzenten: ơ, ư, đ, ă, ấ, ệ. Sehr eindeutig.' }
};
const SCRIPT_GROUPS = [
  { t: 'Thai, Laotisch oder Khmer?', s: ['Thai', 'Laotisch', 'Khmer'] },
  { t: 'Bengalisch, Devanagari oder Tibetisch?', s: ['Bengalisch', 'Devanagari', 'Tibetisch (Dzongkha)'] },
  { t: 'Tamil oder Singhalesisch?', s: ['Tamil', 'Singhalesisch'] },
  { t: 'Japanisch, Chinesisch oder Koreanisch?', s: ['Japanisch', 'Chinesisch (traditionell)', 'Koreanisch'] },
  { t: 'Hebräisch oder Arabisch?', s: ['Hebräisch', 'Arabisch'] },
  { t: 'Griechisch oder Kyrillisch?', s: ['Griechisch', 'Kyrillisch'] }
];
// Lateinische Schrift: Sonderzeichen und Wort für „Straße“
const LATIN = { de: ['ß, ä, ö, ü', 'Straße'], at: ['ß, ä, ö, ü', 'Straße / Gasse'], ch: ['ä, ö, ü (kein ß)', 'Strasse / rue / via'], li: ['ä, ö, ü', 'Strasse'], lu: ['é, ë', 'rue / Strooss'],
  fr: ['é, è, ê, ç, à', 'rue'], be: ['é, è, ë', 'rue / straat'], mc: ['é, è', 'rue / boulevard'], nl: ['ij', 'straat / weg'], es: ['ñ, á, é', 'calle'], ad: ['à, ç, l·l', 'carrer'],
  pt: ['ã, õ, ç', 'rua'], it: ['à, è, ò', 'via'], sm: ['à, è', 'via'], mt: ['ħ, ġ, ż, ċ', 'triq'], gb: ['–', 'Road / Street'], ie: ['á, é, í (Irisch)', 'Road / Bóthar'],
  im: ['–', 'Road'], je: ['–', 'Rue / Road'], gi: ['–', 'Road / Street'], dk: ['æ, ø, å', 'gade / vej'], no: ['æ, ø, å', 'gate / vei'], se: ['å, ä, ö', 'gata / väg'], fi: ['ä, ö', 'katu / tie'],
  ax: ['å, ä, ö', 'gata / väg'], is: ['ð, þ, æ, á', 'gata / vegur'], fo: ['ð, ø, á', 'gøta / vegur'], ee: ['õ, ä, ö, ü', 'tänav / mnt'], lv: ['ā, ē, ī, ū, ķ, ļ, ņ', 'iela'],
  lt: ['ą, č, ė, į, š, ų, ū', 'gatvė'], pl: ['ą, ę, ł, ń, ś, ź, ż', 'ulica (ul.)'], cz: ['ř, ů, ě, č, š, ž', 'ulice'], sk: ['ľ, ĺ, ŕ, ô, ä', 'ulica'], hu: ['ő, ű, á, é', 'utca / út'],
  si: ['č, š, ž', 'ulica / cesta'], hr: ['č, ć, đ, š, ž', 'ulica'], ro: ['ș, ț, ă, â, î', 'strada'], al: ['ë, ç', 'rruga'], xk: ['ë, ç', 'rruga'], tr: ['ğ, ı, ş, ç, ö, ü', 'sokak / cadde'] };

function atlasIntro(kind) {
  return { auto: 'Google-Autos und Begleitfahrzeuge', poller: 'Poller (Leitpfosten)', mast: 'Strommasten', kennzeichen: 'Kennzeichen', schilder: 'Verkehrsschilder', flaggen: 'Flaggen',
    fahrseite: 'Fahrseite', schriften: 'Schriften', markierungen: 'Straßenmarkierungen', landschaft: 'Vegetation & Landschaft', verwechslungen: 'Verwechslungen', bier: 'Biermarken & Tankstellen', domain: 'Domains & Vorwahlen', erkenner: 'Sofort-Erkenner' }[kind];
}
const ATLAS_KINDS = ['fahrseite', 'auto', 'poller', 'mast', 'kennzeichen', 'schilder', 'schriften', 'markierungen', 'landschaft', 'flaggen', 'verwechslungen', 'erkenner', 'bier', 'domain'];
const TOPIC_ATLAS = { fahrseite: 'fahrseite', 'autos-metas': 'auto', poller: 'poller', strommasten: 'mast', kennzeichen: 'kennzeichen', 'schilder-autobahnen': 'schilder', flaggen: 'flaggen',
  schriften: 'schriften', 'schriften-unterscheiden': 'schriften', strassenlinien: 'markierungen', 'vegetation-landschaft': 'landschaft', verwechslungen: 'verwechslungen',
  'bier-tankstellen': 'bier', 'domains-alltag': 'domain', 'sofort-erkenner': 'erkenner', laenderprofile: 'erkenner' };

// Für „Land“ zeigt der Atlas das Land plus seine Verwechslungen – zum Vergleichen
function atlasCountries() {
  if (S.scope.type !== 'land') return scopeCountries();
  const c = BY[S.scope.id]; if (!c) return [];
  const conf = (c.confusions || []).flatMap(x => x.with_countries || []).map(id => BY[id]).filter(Boolean);
  return [c, ...conf.filter((x, i, a) => a.indexOf(x) === i)];
}
const inList = (ids, list) => { const s = new Set(list.map(c => c.id)); return (typeof ids === 'function' ? ids() : ids).filter(id => s.has(id)).map(id => BY[id]); };
const chipsOf = list => `<div class="chips">${list.map(c => `<a class="chip ctry" href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag xs', c.flag.emoji)}<span class="cn">${esc(c.name)}</span></a>`).join('')}</div>`;
function sectionsByCont(list, fn) {
  if (S.scope.type !== 'welt') return fn(list);
  return CONT.map(k => { const l = list.filter(c => c.continent === k.id); return l.length ? `<h2 class="cont-h">${esc(k.name)}</h2>${fn(l)}` : ''; }).join('');
}
function figGrid(items) {
  // items: [{url, cap, c}]
  return `<div class="gal atlas">${items.map(i => `<figure class="af"><button data-lb="${esc(i.url)}" data-cap="${esc(i.cap)}" aria-label="Bild vergrößern">${imgTag(i.url, i.c ? i.c.name : i.cap, '', i.c ? i.c.name : i.cap)}</button><figcaption>${i.c ? `<a href="#land-${i.c.id}">${esc(i.c.name)}</a>` : ''}${i.sub ? `<span class="muted small">${esc(i.sub)}</span>` : ''}</figcaption></figure>`).join('')}</div>`;
}
function catGallery(list, cats) {
  return sectionsByCont(list, l => {
    const items = []; const missing = [];
    l.forEach(c => { const ims = cats.flatMap(k => c.imgs[k] || []); if (ims.length) ims.forEach(i => items.push({ url: i.url, cap: i.caption, c, sub: cats.length > 1 ? i.category_label : '' })); else missing.push(c); });
    return figGrid(items) + (missing.length ? `<p class="muted small">Ohne Bild: ${missing.map(c => esc(c.name)).join(', ')}</p>` : '');
  });
}
function roadSvg(L) {
  if (L.none) return `<div class="road"><div class="asph plain"></div></div>`;
  const dash = L.shortDash ? '14 10' : '34 26';
  const edgeLine = (x) => L.doubleEdge
    ? `<line x1="${x - 4}" y1="0" x2="${x - 4}" y2="100" stroke="${L.edge}" stroke-width="3"/><line x1="${x + 4}" y1="0" x2="${x + 4}" y2="100" stroke="${L.edge}" stroke-width="3"/>`
    : `<line x1="${x}" y1="0" x2="${x}" y2="100" stroke="${L.edge}" stroke-width="4" ${L.edgeDash ? `stroke-dasharray="${dash}"` : ''}/>`;
  return `<svg class="road" viewBox="0 0 200 100" preserveAspectRatio="none" role="img" aria-label="Straße: ${esc(L.t)}"><rect width="200" height="100" fill="#3B3F46"/>${edgeLine(22)}${edgeLine(178)}<line x1="100" y1="0" x2="100" y2="100" stroke="${L.center}" stroke-width="4" ${L.dash ? `stroke-dasharray="${dash}"` : ''}/></svg>`;
}
function warnSvg(W) {
  return W.shape === 'tri'
    ? `<svg class="wsign" viewBox="0 0 100 90" aria-hidden="true"><polygon points="50,6 95,84 5,84" fill="${W.fill}" stroke="#D2202E" stroke-width="9" stroke-linejoin="round"/><text x="50" y="72" text-anchor="middle" font-size="40" font-weight="800" fill="#111">!</text></svg>`
    : `<svg class="wsign" viewBox="0 0 100 100" aria-hidden="true"><rect x="18" y="18" width="64" height="64" rx="5" transform="rotate(45 50 50)" fill="${W.fill}" stroke="#111" stroke-width="4"/><text x="50" y="64" text-anchor="middle" font-size="40" font-weight="800" fill="#111">!</text></svg>`;
}
function signMock(text, sub, color = '#1F6F43') {
  return `<div class="mocksign" style="background:${color}"><span class="ms-main">${esc(text)}</span>${sub ? `<span class="ms-sub">${esc(sub)}</span>` : ''}</div>`;
}
function photoFig(name, cap) {
  return `<figure class="af photo"><button data-lb="${esc(commons(name))}" data-cap="${esc(cap)}" aria-label="Foto vergrößern">${imgTag(commons(name), cap, '', cap)}</button><figcaption><span class="muted small">${esc(cap)} · <a href="${esc(commonsPage(name))}" target="_blank" rel="noopener">Foto: Wikimedia Commons</a></span></figcaption></figure>`;
}
function scriptCard(name, list) {
  const d = SCRIPTS[name] || { samples: [], how: '' };
  const ids = new Set(list.map(c => c.id));
  const samples = d.samples.filter(([id]) => ids.has(id));
  const countries = list.filter(c => (c.scripts || []).some(s => s.script === name));
  const real = countries.map(c => ({ c, im: (c.imgs.direction || [])[0] || (c.imgs.stop || [])[0] })).filter(x => x.im);
  return `<div class="card stack script-card" style="gap:12px"><div class="row between"><h3>${esc(name)}</h3><span class="chip">${countries.length} ${countries.length === 1 ? 'Land' : 'Länder'}</span></div>
    ${samples.length ? `<div class="mockrow">${samples.map(([id, a, b]) => `<div class="mockcell">${signMock(a, b, id === 'gb' ? '#1F4E9C' : '#1F6F43')}<span class="muted small">${esc(BY[id]?.name || '')}${d.letters && d.letters[id] ? ` · <b>${esc(d.letters[id])}</b>` : ''}</span></div>`).join('')}</div>` : ''}
    <p style="margin:0">${esc(d.how)}</p>
    ${real.length ? `<span class="muted tiny" style="text-transform:uppercase">Echte Schilder aus GeoGuessr-Ländern</span>${figGrid(real.slice(0, 6).map(x => ({ url: x.im.url, cap: x.im.caption, c: x.c, sub: x.im.category_label })))}` : ''}
    ${(d.photos || []).length ? `<div class="gal atlas">${d.photos.map(p => photoFig(p, name)).join('')}</div>` : ''}
    ${chipsOf(countries)}</div>`;
}
function atlasBody(kind) {
  const list = atlasCountries();
  if (!list.length) return '<p class="muted">Keine Länder im gewählten Bereich.</p>';
  if (kind === 'auto') return catGallery(list, ['car', 'follow_car']);
  if (kind === 'poller') return catGallery(list, ['bollard']);
  if (kind === 'mast') return catGallery(list, ['pole']);
  if (kind === 'kennzeichen') return catGallery(list, ['plate']);
  if (kind === 'flaggen') return catGallery(list, ['flag']);
  if (kind === 'schilder') {
    const warn = WARN.map(W => ({ W, l: inList(W.c, list) })).filter(x => x.l.length);
    return `${warn.length ? `<h2>Warnschilder – Form & Farbe</h2><div class="stack" style="gap:10px">${warn.map(({ W, l }) => `<div class="card row" style="gap:14px;align-items:flex-start">${warnSvg(W)}<div class="stack" style="gap:8px;flex:1"><b>${esc(W.t)}</b>${chipsOf(l)}</div></div>`).join('')}</div>` : ''}
      <h2>Stoppschilder</h2>${catGallery(list, ['stop'])}<h2>Kurventafeln (Chevrons)</h2>${catGallery(list, ['chevron'])}<h2>Wegweiser</h2>${catGallery(list, ['direction'])}`;
  }
  if (kind === 'fahrseite') {
    const left = list.filter(c => c.driving_side === 'links'), right = list.filter(c => c.driving_side !== 'links');
    return `<div class="card stack" style="gap:10px"><div class="row"><span class="side-ico">L</span><h3>Linksverkehr (${left.length})</h3></div>${left.length ? chipsOf(left) : '<p class="muted" style="margin:0">Kein Land in diesem Bereich.</p>'}</div>
      <div class="card stack" style="gap:10px"><div class="row"><span class="side-ico r">R</span><h3>Rechtsverkehr (${right.length})</h3></div>${chipsOf(right)}</div>
      <div class="warn"><span class="tiny">So erkennst du es</span><p>Parkende Autos, Gegenverkehr, auf welcher Seite die Poller und Schilder stehen. Fallen: US-Jungferninseln fahren links mit US-Autos; Ruanda fährt rechts, Kenia und Uganda links.</p></div>`;
  }
  if (kind === 'markierungen') {
    const rows = LINES.map(L => ({ L, l: L.none ? [] : inList(L.c, list) })).filter(x => x.L.none || x.l.length);
    return `<p class="muted" style="margin:0">Schematische Darstellung: Blick von oben auf eine zweispurige Straße.</p>` + rows.map(({ L, l }) => `<div class="card stack" style="gap:10px"><b>${esc(L.t)}</b>${roadSvg(L)}<p class="small" style="margin:0">${esc(L.note)}</p>${l.length ? chipsOf(l) : ''}</div>`).join('') +
      `<div class="warn"><span class="tiny">Merkregel</span><p>Gelbe Mitte + weiße Ränder = Amerika oder Norwegen. Weiße Mitte + gelbe Ränder = Südafrika-Region oder Irland.</p></div>`;
  }
  if (kind === 'schriften') {
    const present = [...new Set(list.flatMap(c => (c.scripts || []).map(s => s.script)))];
    const nonLatin = present.filter(s => s !== 'Lateinisch');
    const groups = SCRIPT_GROUPS.filter(g => g.s.filter(s => present.includes(s)).length >= 2);
    const latin = list.filter(c => LATIN[c.id]);
    return `${groups.length ? `<h2>Auseinanderhalten</h2>${groups.map(g => `<div class="card stack" style="gap:10px"><b>${esc(g.t)}</b><div class="mockrow">${g.s.filter(s => present.includes(s)).map(s => { const sm = (SCRIPTS[s].samples || []).find(x => list.some(c => c.id === x[0])) || SCRIPTS[s].samples[0]; return sm ? `<div class="mockcell">${signMock(sm[1], '')}<span class="small"><b>${esc(s)}</b><br><span class="muted">${esc(SCRIPTS[s].how)}</span></span></div>` : ''; }).join('')}</div></div>`).join('')}` : ''}
      ${nonLatin.map(s => scriptCard(s, list)).join('')}
      ${latin.length ? `<h2>Lateinische Schrift: Sonderzeichen & „Straße“</h2><p class="muted small" style="margin:0">Straßenschilder verraten die Sprache über Sonderzeichen und das Wort für „Straße“.</p>
        <div class="latin-grid">${latin.map(c => `<a class="latin" href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag xs', c.flag.emoji)}<span><b class="cn">${esc(c.name)}</b><span class="lt-ch">${esc(LATIN[c.id][0])}</span><span class="muted small">${esc(LATIN[c.id][1])}</span></span></a>`).join('')}</div>` : ''}`;
  }
  if (kind === 'landschaft') {
    const rows = VEG.map(V => ({ V, l: inList(V.c, list) })).filter(x => x.l.length);
    return rows.map(({ V, l }) => `<div class="card stack" style="gap:10px"><b>${esc(V.t)}</b>${(V.img || []).length ? `<div class="gal atlas">${V.img.map(n => photoFig(n, V.t)).join('')}</div>` : ''}<p class="small" style="margin:0">${esc(V.note)}</p>${chipsOf(l)}</div>`).join('') +
      `<h2>Landschaft je Land</h2><div class="list">${list.filter(c => c.landscape).map(c => `<a href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<span style="flex:1"><span class="cn">${esc(c.name)}</span><br><span class="sub">${esc(c.landscape)}</span></span></a>`).join('')}</div>
      <div class="warn"><span class="tiny">Sonne & Halbkugel</span><p>Sonne im Süden → Nordhalbkugel. Sonne im Norden → Südhalbkugel. Senkrecht → Tropen. Satellitenschüsseln zeigen zum Äquator.</p></div>`;
  }
  if (kind === 'verwechslungen') {
    const ids = new Set(list.map(c => c.id)); const seen = new Set(); const pairs = [];
    list.forEach(c => (c.confusions || []).forEach(cf => cf.with_countries.forEach(o => { if (!BY[o] || (S.scope.type !== 'land' && !ids.has(o))) return; const k = [c.id, o].sort().join('|'); if (seen.has(k)) return; seen.add(k); pairs.push({ a: c, b: BY[o], how: cf.how_to_tell }); })));
    if (!pairs.length) return '<p class="muted">Keine typischen Verwechslungen in diesem Bereich.</p>';
    const pic = c => { const i = ['car', 'bollard', 'plate', 'pole'].map(k => (c.imgs[k] || [])[0]).find(Boolean); return i ? `<button class="vs-img" data-lb="${esc(i.url)}" data-cap="${esc(i.caption)}">${imgTag(i.url, c.name)}</button>` : ''; };
    return pairs.map(p => `<div class="card stack" style="gap:10px"><div class="vs"><a href="#land-${p.a.id}" class="vs-side">${imgTag(p.a.flag.image_small, '', 'flag sm', p.a.flag.emoji)}<b class="cn">${esc(p.a.name)}</b></a><span class="vs-mid">vs.</span><a href="#land-${p.b.id}" class="vs-side">${imgTag(p.b.flag.image_small, '', 'flag sm', p.b.flag.emoji)}<b class="cn">${esc(p.b.name)}</b></a></div>
      <div class="vs-pics">${pic(p.a)}${pic(p.b)}</div><p class="small" style="margin:0">${esc(p.how)}</p></div>`).join('');
  }
  if (kind === 'erkenner') return sectionsByCont(list, l => `<div class="stack" style="gap:10px">${l.map(c => `<div class="card stack" style="gap:8px"><a href="#land-${c.id}" class="row" style="text-decoration:none;color:var(--ink)">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<b class="cn">${esc(c.name)}</b></a>${(c.unique_clues_rated || []).slice().sort((a, b) => ['eindeutig', 'stark', 'hinweis'].indexOf(a.reliability) - ['eindeutig', 'stark', 'hinweis'].indexOf(b.reliability)).slice(0, 4).map(u => `<div class="clue ${u.reliability}"><span class="tag ${u.reliability}">${esc(u.reliability)}</span>${esc(u.clue)}</div>`).join('')}</div>`).join('')}</div>`);
  if (kind === 'bier') return `<div class="list">${list.filter(c => (c.beer || []).length || (c.gas_stations || []).length).map(c => `<a href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<span style="flex:1"><span class="cn">${esc(c.name)}</span><br><span class="sub">Bier: ${esc((c.beer || []).join(', ') || '–')}${(c.gas_stations || []).length ? ` · Tankstellen: ${esc(c.gas_stations.join(', '))}` : ''}</span></span></a>`).join('')}</div>`;
  if (kind === 'domain') return `<div class="list">${list.map(c => `<a href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<span style="flex:1"><span class="cn">${esc(c.name)}</span><br><span class="sub">${esc(c.domain)} · ${esc(c.phone_code)}</span></span></a>`).join('')}</div>`;
  return '';
}
function vAtlas(kind) {
  if (!ATLAS_KINDS.includes(kind)) return go('lernen');
  view.innerHTML = `<div class="stack"><div class="row between"><button class="icon-btn" onclick="geoBack('lernen')" aria-label="Zurück">${ICON.back}</button>
    <button class="chip" id="hide" aria-pressed="false">Namen verdecken</button></div>
    <div><span class="chip teal">${esc(scopeLabel())}</span><h1 style="margin-top:8px">${esc(atlasIntro(kind))}</h1></div>
    <div class="stack atlas-wrap" id="aw" style="gap:14px">${atlasBody(kind)}</div>
    ${GROUPS_FOR_ATLAS[kind] ? `<button class="btn btn-primary" id="aq">Quiz dazu · ${esc(scopeLabel())}</button>` : ''}</div>`;
  bindCommon();
  $('#hide').onclick = e => { const on = $('#aw').classList.toggle('hidenames'); e.currentTarget.classList.toggle('sel', on); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Namen zeigen' : 'Namen verdecken'; };
  $('#aw').addEventListener('click', e => { if (!$('#aw').classList.contains('hidenames')) return; const f = e.target.closest('figure, .chip.ctry, .latin, .vs-side'); if (f && !f.classList.contains('shown')) { e.preventDefault(); e.stopPropagation(); f.classList.add('shown'); } }, true);
  const aq = $('#aq'); if (aq) aq.onclick = () => startQuiz({ mode: 'practice', n: 15, groups: GROUPS_FOR_ATLAS[kind], title: atlasIntro(kind) });
}
const GROUPS_FOR_ATLAS = { auto: ['auto'], poller: ['poller'], mast: ['mast'], kennzeichen: ['kennzeichen'], schilder: ['schilder'], flaggen: ['flagge'], fahrseite: ['fahrseite'],
  schriften: ['schrift'], erkenner: ['erkenner'], verwechslungen: ['erkenner', 'auto', 'poller', 'kennzeichen'], bier: ['bier'], domain: ['domain'] };

/* ---------- Ansicht: Häufigkeitskarte ---------- */
let MAPLIB = null, WORLD = null, MAPMODE = 'freq';
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function ensureMap() {
  if (!MAPLIB) MAPLIB = Promise.all([loadScript('https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js'), loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js')])
    .then(() => fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json')).then(r => r.json()).then(t => { WORLD = topojson.feature(t, t.objects.countries); });
  return MAPLIB;
}
function vKarte() {
  const small = C.filter(c => !['ru', 'us', 'ca', 'br', 'au', 'in', 'ar', 'kz', 'mx', 'id', 'gl'].includes(c.id) && c.frequency >= 1);
  view.innerHTML = `<div class="stack"><div class="row"><button class="icon-btn" onclick="geoBack('suche')" aria-label="Zurück">${ICON.back}</button><h1>Häufigkeitskarte</h1></div>
    <div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button data-m="freq" class="${MAPMODE === 'freq' ? 'sel' : ''}">Häufigkeit</button><button data-m="prog" class="${MAPMODE === 'prog' ? 'sel' : ''}">Mein Fortschritt</button></div>
    <div class="map" id="map"><div class="loading" style="min-height:100%"><div class="spinner"></div></div></div>
    <div class="legend" id="leg"></div>
    <p class="muted small" style="margin:0">${MAPMODE === 'freq' ? 'Je kräftiger, desto öfter landest du dort in normalen Weltkarten. Dunkle Länder haben keine offizielle Street-View-Abdeckung – dort landest du nie. Wo genau innerhalb eines Landes (z. B. welche Regionen in Australien), kommt in einer späteren Version.' : 'Türkis = sicher erkannt, Orange = gelernt, Blaugrau = noch neu.'}</p>
    <h2>Häufigste Länder</h2><div class="list">${C.filter(c => c.frequency === 3).sort((a, b) => a.name.localeCompare(b.name, 'de')).map(c => `<a href="#land-${c.id}">${imgTag(c.flag.image_small, '', 'flag sm', c.flag.emoji)}<span style="flex:1">${esc(c.name)}<br><span class="sub">${esc(c.continent_name)}</span></span><span class="dot ${status(c.id)}"></span></a>`).join('')}</div></div>`;
  view.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { MAPMODE = b.dataset.m; vKarte(); });
  const FREQ_COL = { 3: '#2EE6C5', 2: '#1C9C88', 1: '#145E55' }, PROG_COL = { sicher: '#2EE6C5', gelernt: '#FFB547', neu: '#3A4766' };
  $('#leg').innerHTML = MAPMODE === 'freq'
    ? `<span><i style="background:${FREQ_COL[3]}"></i>sehr häufig</span><span><i style="background:${FREQ_COL[2]}"></i>mittel</span><span><i style="background:${FREQ_COL[1]}"></i>selten</span><span><i style="background:#1A2338"></i>keine Abdeckung</span>`
    : `<span><i style="background:${PROG_COL.sicher}"></i>sicher</span><span><i style="background:${PROG_COL.gelernt}"></i>gelernt</span><span><i style="background:${PROG_COL.neu}"></i>neu</span>`;
  ensureMap().then(() => {
    const box = $('#map'); if (!box) return;
    const num2id = {}; Object.entries(ISO).forEach(([id, nums]) => nums.forEach(n => num2id[n] = id));
    const W = box.clientWidth, H = box.clientHeight;
    const proj = d3.geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
    const path = d3.geoPath(proj);
    const feats = WORLD.features.map(f => ({ f, id: num2id[f.id] || (f.properties?.name === 'Kosovo' ? 'xk' : null) }));
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weltkarte nach ${MAPMODE === 'freq' ? 'Häufigkeit' : 'Fortschritt'}">${feats.map(({ f, id }) => {
      const c = id && BY[id]; const col = c ? (MAPMODE === 'freq' ? FREQ_COL[c.frequency] : PROG_COL[status(id)]) : '#1A2338';
      return `<path d="${path(f) || ''}" fill="${col}" ${c ? `data-c="${id}" style="cursor:pointer"` : ''}></path>`;
    }).join('')}</svg><div class="maptip" id="tip" hidden></div>`;
    box.querySelectorAll('[data-c]').forEach(p => p.onclick = () => {
      const c = BY[p.dataset.c], tip = $('#tip');
      tip.innerHTML = `<span><b>${esc(c.name)}</b> · ${esc(MAPMODE === 'freq' ? c.frequency_label : STATUS_LABEL[status(c.id)])}</span><a class="chip teal" style="min-height:36px;text-decoration:none" href="#land-${c.id}">Ansehen</a>`;
      tip.hidden = false;
    });
  }).catch(() => { const box = $('#map'); if (box) box.innerHTML = '<div class="ph" style="height:100%">Die Karte konnte nicht geladen werden. Prüfe deine Internetverbindung.</div>'; });
}

/* ---------- Ansicht: Profil ---------- */
function vProfil() {
  const rk = rank(), st = streakNow();
  const days = []; for (let i = 27; i >= 0; i--) days.push(addDays(dayStr(), -i));
  const maxD = Math.max(1, ...days.map(d => S.days[d] || 0));
  view.innerHTML = `<div class="stack"><div class="row"><a class="icon-btn" href="#start" aria-label="Zurück">${ICON.back}</a><h1>Hallo ${esc(S.name)}</h1></div>
    <div class="grid3"><div class="fact"><span>Serie</span><b>${st} ${st === 1 ? 'Tag' : 'Tage'}</b></div><div class="fact"><span>Punkte</span><b>${S.xp}</b></div><div class="fact"><span>Rang</span><b>${esc(rk.name)}</b></div></div>
    <div class="card stack" style="gap:10px"><b>Deine letzten 4 Wochen</b><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px">${days.map(d => { const n = S.days[d] || 0; return `<div title="${d}: ${n} Fragen" style="aspect-ratio:1;border-radius:6px;background:${n ? `rgba(46,230,197,${0.25 + 0.75 * n / maxD})` : 'var(--line)'}"></div>`; }).join('')}</div>
      <span class="muted small">Je heller, desto mehr Fragen an diesem Tag. Ein verpasster Tag pro Woche wird vom Serien-Schutz verziehen.</span></div>
    <div class="card stack" style="gap:12px"><b>Einstellungen</b>
      <div><label class="lbl" for="nm">Name</label><input id="nm" type="text" maxlength="30" value="${esc(S.name)}"></div>
      <div><label class="lbl" for="gl">Tagesziel</label><select id="gl">${[10, 20, 30, 50].map(n => `<option value="${n}" ${S.goal === n ? 'selected' : ''}>${n} Fragen pro Tag</option>`).join('')}</select></div>
      <div class="toggle"><span>Fragen automatisch vorlesen</span><button class="switch" role="switch" aria-checked="${S.voice}" id="vc" aria-label="Automatisch vorlesen"></button></div>
      <button class="btn btn-ghost" id="vt">${ICON.speaker} Stimme testen</button></div>
    <div class="card stack" style="gap:10px"><b>Fortschritt sichern</b><p class="muted small" style="margin:0">Dein Fortschritt liegt nur in diesem Browser. Lade ab und zu eine Sicherung herunter – damit kannst du ihn auch auf ein anderes Gerät mitnehmen.</p>
      <button class="btn btn-primary" id="ex">Sicherung herunterladen</button>
      <label class="btn btn-ghost" for="im" style="cursor:pointer">Sicherung laden</label><input type="file" id="im" accept="application/json,.json" hidden>
      <button class="btn btn-ghost" id="rs" style="color:var(--orange)">Alles zurücksetzen</button></div></div>`;
  $('#nm').onchange = e => { const v = e.target.value.trim(); if (v) { S.name = v; save(); toast(`Alles klar, ${v}!`); } };
  $('#gl').onchange = e => { S.goal = +e.target.value; save(); };
  $('#vc').onclick = e => { S.voice = !S.voice; save(); e.currentTarget.setAttribute('aria-checked', S.voice); if (S.voice) speak(`Okay ${S.name}, ab jetzt lese ich dir die Fragen vor.`); };
  $('#vt').onclick = () => speak(`Hallo ${S.name}! So klinge ich. Welches Land hat einen Schnorchel am Google-Auto?`);
  $('#ex').onclick = () => { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `geo-trainer-sicherung-${dayStr()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Sicherung heruntergeladen.'); };
  $('#im').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const d = JSON.parse(t); if (!d || typeof d !== 'object' || !('lt' in d)) throw 0; S = Object.assign(structuredClone(DEFAULT), d); save(); toast(`Sicherung geladen – willkommen zurück, ${S.name}!`); vProfil(); }).catch(() => toast('Diese Datei ist keine gültige Sicherung.')); };
  let armed = false;
  $('#rs').onclick = e => { if (!armed) { armed = true; e.currentTarget.textContent = 'Wirklich alles löschen? Nochmal tippen'; return; } localStorage.removeItem(KEY); load(); go('start'); render(); };
}

/* ---------- Start ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
load();
loadData().then(render).catch(err => {
  console.error(err);
  view.innerHTML = `<div class="loading"><p>Die Daten konnten nicht geladen werden.</p><p class="small">Öffne die App über ihre Internetadresse (nicht als Datei) und prüfe deine Verbindung.</p><button class="btn btn-primary" onclick="location.reload()">Nochmal versuchen</button></div>`;
});
}
