'use strict';
/* Reminder: Notizen und To-dos in Sheets. Alles liegt nur auf diesem Gerät (localStorage). */
const KEY = 'klartext-v1'; // nie ändern, daran hängen die Einträge
const BASE = [
  { id: 'tag', name: 'Tag', type: 'list', period: 'day' },
  { id: 'woche', name: 'Woche', type: 'list', period: 'week' },
  { id: 'jahr', name: 'Jahr', type: 'list', period: 'year' },
  { id: 'ideen', name: 'Ideen', type: 'notes' },
];
const HINT = {
  tag: 'Was steht heute an?', woche: 'Was steht diese Woche an?',
  jahr: 'Dein Plan fürs Jahr?', ideen: 'Was fällt dir ein?',
};
const $ = s => document.querySelector(s);
const main = $('#main'), editor = $('#editor'), box = $('#box');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ICON = {
  home: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  tag: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
  woche: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  jahr: 'M5 21V4h13l-3 4.5 3 4.5H5',
  ideen: 'M9 18h6M10 21h4M8 15a6.5 6.5 0 1 1 8 0v0H8z',
  list: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6.5h8M12 13.5h8M12 20h8M5 20h1',
  notes: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L21 21',
  more: 'M4 7h16M4 12h16M4 17h16', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7', star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
// Auswahl für eigene Sheets
const PICK = {
  einkauf: ['Einkaufswagen', 'M2 4h3l2.5 11h10l2-8H6M9 18v3M16 18v3'], reise: ['Flugzeug', 'M21 3L3 10l7 3 3 7zM10 13l5-5'],
  haus: ['Haus', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], arbeit: ['Koffer', 'M3 8h18v12H3zM9 8V4h6v4M3 13h18'],
  sport: ['Hantel', 'M8 12h8M8 7v10M16 7v10M4 9v6M20 9v6'], ball: ['Ball', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M20.500 10L16 11M17.500 19l-3-3.500M6.500 19l3-3.500M3.500 10L8 11'],
  geld: ['Euro', 'M18 6a7 7 0 1 0 0 12M4 10h10M4 14h9'], buch: ['Buch', 'M12 6v14M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1'],
  herz: ['Herz', 'M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 20 9.200C20 15 12 20 12 20z'], essen: ['Besteck', 'M7 3v18M4 3v6h6V3M17 21V3c-3 2-3.500 7-3 10h3'],
  geschenk: ['Geschenk', 'M4 12h16v9H4zM3 8h18v4H3zM12 8v13M12 8C6 8 7 2 12 8 17 2 18 8 12 8'], musik: ['Musik', 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
  auto: ['Auto', 'M3 17v-5l3-6h12l3 6v5zM3 12h18M7 17v3M17 17v3'], handy: ['Handy', 'M7 2h10v20H7zM11 18h2'],
  film: ['Film', 'M3 5h18v14H3zM10 9l5 3-5 3z'], stern: ['Stern', 'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z'],
};
for (const k in PICK) ICON['s-' + k] = PICK[k][1];
Object.assign(ICON, { mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4' });
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const sheetIcon = s => icon(ICON[s.id] && BASE.some(b => b.id === s.id) ? s.id : PICK[s.icon] ? 's-' + s.icon : s.type);

/* ---------- Speichern ---------- */
function clean(raw) { // prüft gespeicherte oder zurückgeholte Daten
  const own = (Array.isArray(raw?.sheets) ? raw.sheets : [])
    .filter(s => s && s.id && s.name && !BASE.some(b => b.id === s.id))
    .map(s => ({ id: String(s.id), name: String(s.name).slice(0, 40), type: s.type === 'notes' ? 'notes' : 'list', icon: Object.hasOwn(PICK, s.icon) ? s.icon : '' }));
  const sheets = [...BASE, ...own];
  const items = (Array.isArray(raw?.items) ? raw.items : [])
    .filter(i => i && i.id && typeof i.text === 'string' && sheets.some(s => s.id === i.sheet))
    .map(i => ({
      id: String(i.id), sheet: i.sheet, text: i.text, star: !!i.star, done: Number(i.done) || 0,
      start: /^\d{4}-\d\d-\d\d$/.test(i.start) ? i.start : '', made: Number(i.made) || Date.now(), edited: Number(i.edited) || 0,
      due: Number(i.due) || 0, sent: Number(i.sent) || 0,
    }));
  return { sheets, items };
}
let state;
function load() {
  const txt = localStorage.getItem(KEY);
  try { state = clean(txt ? JSON.parse(txt) : null); }
  catch { localStorage.setItem(KEY + '-defekt', txt); state = clean(null); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch { toast('Speichern hat nicht geklappt. Der Speicher ist voll oder gesperrt.'); return false; }
}
const sheet = id => state.sheets.find(s => s.id === id);
const item = id => state.items.find(i => i.id === id);

/* ---------- Zeiträume ---------- */
const dkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function begin(period, step = 0, d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth(), t = d.getDate();
  if (period === 'week') return new Date(y, m, t - (d.getDay() + 6) % 7 + 7 * step);
  if (period === 'year') return new Date(y + step, 0, 1);
  return new Date(y, m, t + step);
}
const fmt = (d, o) => d.toLocaleDateString('de-DE', o);
function weekNo(d) { // Kalenderwoche nach ISO
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7);
  const a = new Date(t.getFullYear(), 0, 4);
  return 1 + Math.round(((t - a) / 864e5 - 3 + (a.getDay() + 6) % 7) / 7);
}
function when(s, step = 0) {
  const b = begin(s.period, step);
  if (s.period === 'day') return fmt(b, { weekday: 'long', day: 'numeric', month: 'long' });
  if (s.period === 'week') {
    const e = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 6), o = { day: 'numeric', month: 'short' };
    return `KW ${weekNo(b)}, ${fmt(b, o)} bis ${fmt(e, o)}`;
  }
  if (s.period === 'year') return String(b.getFullYear());
  return s.type === 'notes' ? 'Notizen' : 'Liste';
}
const steps = s => ({
  day: ['Heute', 'Ab morgen'], week: ['Diese Woche', 'Ab nächster Woche'],
  year: [String(begin('year').getFullYear()), 'Ab ' + begin('year', 1).getFullYear()],
})[s.period];
function since(i, s) { // offen geblieben aus einem früheren Zeitraum
  if (!s.period || i.done || !i.start || i.start >= dkey(begin(s.period))) return '';
  const d = new Date(i.start + 'T12:00');
  if (s.period === 'year') return 'aus ' + d.getFullYear();
  if (s.period === 'week') return 'aus KW ' + weekNo(d);
  return i.start === dkey(begin('day', -1)) ? 'von gestern' : 'vom ' + fmt(d, { day: 'numeric', month: 'short' });
}

/* ---------- Was steht in einem Sheet? ---------- */
let fresh = new Set(); // gerade abgehakt: bleibt stehen, damit beim Abhaken nichts verrutscht
function split(s) {
  const all = state.items.filter(i => i.sheet === s.id);
  if (s.type === 'notes') return { now: all.sort((a, b) => b.star - a.star || b.made - a.made), next: [], old: [] };
  const cur = dkey(begin(s.period)), from = +begin(s.period);
  const low = i => i.done && !fresh.has(i.id) ? 1 : 0;
  const sort = l => l.sort((a, b) => low(a) - low(b) || (low(a) ? b.done - a.done : b.star - a.star || a.made - b.made));
  const later = i => s.period && i.start > cur;
  return {
    now: sort(all.filter(i => !later(i) && (!i.done || i.done >= from))),
    next: sort(all.filter(later)).sort((a, b) => a.start.localeCompare(b.start)),
    old: all.filter(i => !later(i) && i.done && i.done < from).sort((a, b) => b.done - a.done),
  };
}
const startFor = (s, due, st = 0) => { // ein Punkt mit Erinnerung liegt an dem Tag, für den sie gilt
  if (!s.period) return '';
  const cur = dkey(begin(s.period, st)), d = due ? dkey(begin(s.period, 0, new Date(due))) : cur;
  return due && d > dkey(begin(s.period)) ? d : due ? dkey(begin(s.period)) : cur;
};
const open = l => l.filter(i => !i.done).length;

/* ---------- Ansichten ---------- */
let view = 'home', step = 0, target = 'tag', query = '';
function go(v) {
  view = v; step = 0; fresh.clear();
  if (v === 'home') target = 'tag';
  render(); main.scrollTop = 0;
}
function render() {
  micOff();
  if (view !== 'home' && view !== 'search' && view !== 'rueckblick' && !sheet(view)) view = 'home';
  main.className = view === 'home' ? 'home' : '';
  main.innerHTML = view === 'home' ? vHome() : view === 'search' ? vSearch() : view === 'rueckblick' ? vReview() : vSheet(sheet(view));
  refresh();
}
function refresh() { // erneuert nur die Inhalte, das Eingabefeld (und die Tastatur) bleibt
  drawNav();
  const body = $('#body');
  if (view === 'home') body.innerHTML = tiles();
  else if (view === 'search') body.innerHTML = hits();
  else if (view === 'rueckblick') body.innerHTML = review();
  else { drawHead(sheet(view)); body.innerHTML = list(sheet(view)); }
}
function drawNav() {
  const tab = (id, ic, name, n, extra) => `<button data-act="go" data-id="${esc(id)}" class="${extra ? 'extra' : ''}" ${view === id || (id === 'home' && extra === undefined && !sheet(view)) ? 'aria-current="page"' : ''}>
    ${ic}<span>${esc(name)}</span>${n ? `<b>${n}</b>` : ''}</button>`;
  $('#nav').innerHTML = `<div class="logo"><svg viewBox="78 90 344 308" aria-hidden="true"><path d="M96 158l38 38 70-80M96 330l38 38 70-80M252 164h168M252 336h168"/></svg>Reminder</div>`
    + tab('home', icon('home'), 'Übersicht')
    + state.sheets.map(s => tab(s.id, sheetIcon(s), s.name, s.type === 'list' ? open(split(s).now) : 0, !BASE.some(b => b.id === s.id))).join('');
}
const micBtn = sel => `<button type="button" class="mic" data-act="mic" data-id="${sel}" aria-pressed="false" aria-label="Einsprechen">${icon('mic')}</button>`;
const composer = (hint, notes) => `<form id="add"><textarea id="new" rows="1" placeholder="${esc(hint)}" aria-label="${esc(hint)}" enterkeyhint="done"></textarea>${micBtn('#new')}
  <button class="plus" aria-label="${notes ? 'Notiz anlegen' : 'Eintragen'}">${icon('plus')}</button></form>`;

function vHome() {
  return `<header><div><p class="when">${esc(fmt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>Übersicht</h1></div>
    <div class="tools"><button data-act="go" data-id="search" aria-label="Suchen">${icon('search')}</button><button data-act="menu" aria-label="Mehr">${icon('more')}</button></div></header>
    <div class="dock">${composer(hint(sheet(target)))}<div class="chips" id="target" role="group" aria-label="In welches Sheet?">${chips()}</div></div><div id="body"></div>`;
}
const hint = s => HINT[s.id] || (s.type === 'notes' ? 'Neue Notiz …' : 'Neuer Punkt …');
const chips = () => state.sheets.map(s => `<button type="button" data-act="target" data-id="${esc(s.id)}" aria-pressed="${s.id === target}">${esc(s.name)}</button>`).join('');
const first = t => t.trim().split('\n')[0];
function tiles() {
  const one = s => {
    const { now } = split(s), n = s.type === 'list' ? open(now) : now.length;
    const word = s.type === 'list' ? (n ? 'offen' : now.length ? 'alles erledigt' : 'leer') : n === 1 ? 'Notiz' : n ? 'Notizen' : 'leer';
    const top = `<button class="open" data-act="go" data-id="${esc(s.id)}"><span class="name">${sheetIcon(s)}${esc(s.name)}</span><span class="n">${n ? `<b>${n}</b> ` : ''}${word}</span></button>`;
    if (s.id === target) { // großer roter Kasten: das oben gewählte Sheet
      const shown = now.filter(i => !i.done || fresh.has(i.id));
      const none = now.length ? 'Hier ist alles erledigt.' : 'Noch leer. Oben eintippen und los.';
      return `<section class="tile hero">${top}${shown.length ? `<ul>${shown.slice(0, 6).map(i => row(i, s)).join('')}</ul>` : `<p class="none">${none}</p>`}
        ${shown.length > 6 ? `<button class="rest" data-act="go" data-id="${esc(s.id)}">${shown.length - 6} weitere ansehen</button>` : ''}</section>`;
    }
    const peek = now.filter(i => !i.done).slice(0, 3);
    return `<section class="tile">${top}${peek.length ? `<div class="peek">${peek.map(i => `<p>${esc(first(i.text))}</p>`).join('')}</div>` : ''}</section>`;
  };
  return `<div class="tiles">${reviewDay() ? reviewTile() : ''}${[sheet(target), ...state.sheets.filter(s => s.id !== target)].map(one).join('')}<button class="tile new" data-act="newsheet">${icon('plus')}Neues Sheet</button>${reviewDay() ? '' : reviewTile()}</div>`;
}
function vSheet(s) {
  const own = !BASE.some(b => b.id === s.id), st = steps(s);
  return `<header>${own ? `<button class="back" data-act="go" data-id="home" aria-label="Zurück zur Übersicht">${icon('back')}</button>` : ''}
    <div><p class="when" id="when"></p><h1>${esc(s.name)}</h1></div>
    <div class="tools"><span id="score"></span>${own ? `<button data-act="editsheet" aria-label="Sheet bearbeiten">${icon('more')}</button>` : ''}</div></header><div id="bar"><i></i></div>
    <div class="dock">${st ? `<div class="seg" role="group" aria-label="Zeitraum">${st.map((t, n) => `<button data-act="step" data-id="${n}" aria-pressed="${n === step}">${t}</button>`).join('')}</div>` : ''}
    ${composer(hint(s), s.type === 'notes')}</div><div id="body"></div>`;
}
function drawHead(s) {
  const p = split(s), l = step ? p.next : p.now, done = l.length - open(l);
  $('#when').textContent = (step ? 'ab ' : '') + when(s, step);
  if (s.period) $('#new').placeholder = step ? { day: 'Was steht morgen an?', week: 'Was kommt danach?', year: 'Dein Plan fürs neue Jahr?' }[s.period] : HINT[s.id];
  $('#score').textContent = s.type === 'list' && l.length ? `${done}/${l.length}` : '';
  $('#score').title = `${done} von ${l.length} erledigt`;
  $('#bar').hidden = s.type === 'notes';
  $('#bar i').style.transform = `scaleX(${l.length ? done / l.length : 0})`;
}
const bell = i => i.due && !i.done ? `<em class="due">${icon('bell')}${dueText(i.due)}${i.sent !== i.due && i.due > Date.now() ? ', noch nicht gesendet' : ''}</em>` : '';
function row(i, s) {
  const [t, ...more] = i.text.trim().split('\n'), rest = more.join(' ').trim(), old = since(i, s);
  return `<li class="row ${i.done ? 'done' : ''} ${i.star ? 'star' : ''}" data-row="${esc(i.id)}">
    ${s.type === 'notes' ? '' : `<button class="tick" role="checkbox" aria-checked="${!!i.done}" aria-label="${esc(t)}" data-act="tick" data-id="${esc(i.id)}"><span>${icon('check')}</span></button>`}
    <button class="text" data-act="edit" data-id="${esc(i.id)}"><span>${esc(t)}</span>${rest ? `<small>${esc(rest)}</small>` : ''}${old ? `<em>${old}</em>` : ''}${bell(i)}</button>
    ${i.star ? `<span class="mark" title="Wichtig">${icon('star')}</span>` : ''}</li>`;
}
function card(i, name) {
  const [t, ...more] = i.text.trim().split('\n'), rest = more.join('\n').trim();
  return `<button class="card ${i.star ? 'star' : ''} ${i.done ? 'done' : ''}" data-act="edit" data-id="${esc(i.id)}" data-row="${esc(i.id)}"><strong>${esc(t)}</strong>${rest ? `<p>${esc(rest)}</p>` : ''}
    ${bell(i)}<small>${i.star ? icon('star') : ''}${esc(name || fmt(new Date(i.made), { day: 'numeric', month: 'short', year: 'numeric' }))}</small></button>`;
}
function list(s) {
  const p = split(s), l = step ? p.next : p.now;
  if (s.type === 'notes') return l.length ? `<div class="cards">${l.map(i => card(i)).join('')}</div>`
    : `<p class="empty">Noch leer. Tippe oben einen Gedanken ein, oder drück direkt auf das Plus für eine längere Notiz.</p>`;
  const old = !step && p.old.length ? `<details><summary>Früher erledigt (${p.old.length})</summary><ul>${p.old.slice(0, 200).map(i => row(i, s)).join('')}</ul>
    <button class="btn ghost" data-act="clear">Früher Erledigtes löschen</button></details>` : '';
  return (l.length ? `<ul>${l.map(i => row(i, s)).join('')}</ul>`
    : `<p class="empty">${step ? `Für ${s.period === 'day' ? 'morgen' : s.period === 'week' ? 'nächste Woche' : begin('year', 1).getFullYear()} ist noch nichts geplant.` : 'Noch leer. Tippe oben deinen ersten Punkt ein.'}<br>Mehrere Zeilen auf einmal einfügen geht auch: Jede Zeile wird ein eigener Punkt.</p>`) + old;
}
const vSearch = () => `<header><button class="back" data-act="go" data-id="home" aria-label="Zurück zur Übersicht">${icon('back')}</button><div><h1>Suchen</h1></div></header>
  <div class="dock"><div class="field"><input id="q" type="search" placeholder="In allen Sheets suchen" aria-label="In allen Sheets suchen" autocomplete="off" value="${esc(query)}">${micBtn('#q')}</div></div><div id="body"></div>`;
function hits() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const f = state.items.filter(i => words.every(w => i.text.toLowerCase().includes(w))).sort((a, b) => b.made - a.made).slice(0, 100);
  return f.length ? `<div class="cards">${f.map(i => card(i, sheet(i.sheet).name + (i.done ? ', erledigt' : ''))).join('')}</div>` : '<p class="empty">Nichts gefunden.</p>';
}

/* ---------- Eintragen ---------- */
const make = (s, text, st = 0, n = 0, due = 0) => ({ id: uid(), sheet: s.id, text, star: false, done: 0, due, sent: 0, start: startFor(s, due, st), made: Date.now() + n, edited: Date.now() });
function add() {
  if (micFinish('#new', add)) return;
  micOff();
  const f = $('#new'), s = sheet(view === 'home' ? target : view), txt = f.value.trim();
  if (!txt) { if (s.type === 'notes' && view !== 'home') openEditor(make(s, ''), true); else f.focus(); return; }
  const parts = s.type === 'notes' ? [txt]
    : txt.split('\n').map(l => l.replace(/^\s*(?:[-*•◦–]\s+)?(?:\[[ xX]?\]\s*)?/, '').trim()).filter(Boolean);
  const st = view === 'home' ? 0 : step, asks = [];
  const neu = parts.map((t, n) => {
    const r = t.includes('\n') ? null : readReminder(t, st && s.period === 'day' ? 1 : 0);
    const i = make(s, r ? r.text : t, st, n, r?.due);
    if (r) asks.push({ i, gone: r.gone });
    return i;
  });
  if (!neu.length) return;
  state.items.push(...neu);
  if (!save()) { state.items = state.items.filter(i => !neu.includes(i)); return; } // Text bleibt im Feld stehen
  f.value = ''; grow(f); refresh();
  const el = document.querySelector(`[data-row="${neu[neu.length - 1].id}"]`);
  if (el) { el.classList.add('neu'); el.scrollIntoView({ block: 'nearest' }); }
  if (asks.length === 1) {
    const { i, gone } = asks[0];
    if (i.due) { toast(`Steht in „${s.name}“, ${dueText(i.due)}`); send(i); }
    else { openEditor(i, false); toast(gone ? 'Der Zeitpunkt ist schon vorbei. Wähle einen neuen.' : 'Wann soll ich dich erinnern?'); }
  } else if (asks.length) toast('Mehrere Erinnerungen: Tippe jede einmal an, um sie zu senden.');
  else if (view === 'home') toast(`${neu.length > 1 ? neu.length + ' Punkte' : 'Steht'} in „${s.name}“`);
}
function grow(f) { if (!f.value) { f.style.height = ''; return; } f.style.height = 'auto'; f.style.height = Math.min(f.scrollHeight, 160) + 'px'; }
function tick(id) {
  const i = item(id);
  i.done = i.done ? 0 : Date.now(); i.edited = Date.now(); fresh.add(id);
  save(); refresh();
  const b = document.querySelector(`[data-act="tick"][data-id="${CSS.escape(id)}"]`);
  if (b) { b.focus({ preventScroll: true }); if (i.done) b.classList.add('pop'); }
}
function remove(i, text = i.text) {
  state.items = state.items.filter(x => x !== i); save(); refresh();
  toast('Gelöscht', () => { i.text = text; state.items.push(i); save(); refresh(); });
}

/* ---------- Eintrag bearbeiten ---------- */
let ed = null; // { i, neu, before }
function openEditor(i, neu) {
  ed = { i, neu, before: i.text };
  drawEditor(); editor.showModal(); if (neu) $('#ed').focus();
}
function drawEditor() {
  const { i } = ed, s = sheet(i.sheet);
  editor.innerHTML = `<div class="edtop"><button class="btn" data-act="edclose">Fertig</button><span></span>
      ${micBtn('#ed')}<button data-act="edstar" aria-pressed="${i.star}" aria-label="Wichtig">${icon('star')}</button><button data-act="eddel" aria-label="Löschen">${icon('trash')}</button></div>
    <textarea id="ed" aria-label="Text" placeholder="${s.type === 'notes' ? 'Erste Zeile ist die Überschrift' : 'Text'}">${esc(i.text)}</textarea>
    <label class="lbl" for="due">Erinnern am</label><div class="duebox"><input type="datetime-local" id="due" value="${i.due ? localISO(i.due) : ''}"><div id="duesend"></div></div>
    <p class="lbl">Liegt in</p><div class="chips" role="group" aria-label="Sheet wechseln">${state.sheets.map(x => `<button data-act="edmove" data-id="${esc(x.id)}" aria-pressed="${x.id === i.sheet}">${esc(x.name)}</button>`).join('')}</div>`;
  drawDue();
}
function drawDue() {
  const { i } = ed;
  $('#duesend').innerHTML = i.due ? `<button class="btn" data-act="edsend">${i.sent === i.due ? 'Nochmal senden' : 'An Erinnerungen senden'}</button>` : '';
}
function keep() { // neue Notiz erst speichern, wenn etwas drinsteht
  if (ed.neu && ed.i.text.trim()) { state.items.push(ed.i); ed.neu = false; }
  if (!ed.neu) save();
}
function closeEditor() { // sofort aufräumen, das close-Ereignis des Browsers kommt manchmal verspätet
  micOff();
  const e = ed; ed = null;
  document.body.append(toastEl);
  if (editor.open) editor.close();
  if (!e || e.neu) return;
  if (state.items.includes(e.i) && !e.i.text.trim()) return remove(e.i, e.before);
  refresh();
}
editor.addEventListener('close', () => { if (!editor.open) closeEditor(); }); // Esc-Taste
editor.addEventListener('input', e => {
  if (e.target.id !== 'ed') return;
  ed.i.text = e.target.value; ed.i.edited = Date.now(); keep();
});

/* ---------- Fenster ---------- */
function show(html) { box.innerHTML = html; if (!box.open) box.showModal(); }
function sheetForm(s) {
  show(`<form data-form="sheet" data-id="${esc(s?.id || '')}"><h2>${s ? 'Sheet bearbeiten' : 'Neues Sheet'}</h2>
    <label class="lbl" for="sname">Name</label><div class="field"><input id="sname" maxlength="40" required autocomplete="off" placeholder="z. B. Einkaufen, Reisen, Projekte" value="${esc(s?.name || '')}">${micBtn('#sname')}</div>
    ${s ? '' : `<div class="kinds"><label><input type="radio" name="type" value="list" checked>${icon('list')}<strong>Liste</strong><small>zum Abhaken</small></label>
    <label><input type="radio" name="type" value="notes">${icon('notes')}<strong>Notizen</strong><small>zum Aufschreiben</small></label></div>`}
    <p class="lbl sym">Symbol</p><div class="picks">${['', ...Object.keys(PICK)].map(k => `<label title="${k ? PICK[k][0] : 'Standard'}"><input type="radio" name="icon" value="${k}" aria-label="${k ? PICK[k][0] : 'Standard'}" ${k === (s?.icon || '') ? 'checked' : ''}>${icon(k ? 's-' + k : s?.type || 'list')}</label>`).join('')}</div>
    <div class="act">${s ? '<button type="button" class="btn ghost" data-act="delsheet">Löschen</button>' : ''}<button type="button" class="btn ghost" data-act="close">Abbrechen</button><button class="btn">${s ? 'Speichern' : 'Anlegen'}</button></div></form>`);
}
let yes = null;
function ask(title, text, label, fn) {
  yes = fn;
  show(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="act"><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="yes">${esc(label)}</button></div>`);
}
let tt;
const toastEl = $('#toast');
function toast(text, undo, label = 'Rückgängig', ms = 6000) {
  const t = toastEl;
  (editor.open ? editor : box.open ? box : document.body).append(t); // sonst läge der Hinweis hinter dem offenen Fenster
  t.innerHTML = `<span>${esc(text)}</span>${undo ? `<button>${label}</button>` : ''}`;
  if (undo) t.querySelector('button').onclick = () => { t.className = ''; undo(); };
  t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, undo ? ms : Math.max(2200, text.length * 65));
}

/* ---------- Sicherung ---------- */
async function backup() {
  const name = `reminder-sicherung-${dkey(new Date())}.json`;
  const file = new File([JSON.stringify(state, null, 1)], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const raw = JSON.parse(await f.text());
    if (!Array.isArray(raw?.items)) throw 0;
    const inn = clean(raw), before = state;
    const neu = inn.items.filter(i => !item(i.id));
    state = { sheets: [...state.sheets, ...inn.sheets.filter(s => !sheet(s.id))], items: [...state.items, ...neu] };
    if (!save()) { state = before; return; }
    box.close(); render(); toast(neu.length === 1 ? '1 Eintrag zurückgeholt' : `${neu.length} Einträge zurückgeholt`);
  } catch { box.close(); toast('Das ist keine Sicherung aus dieser App.'); }
});

/* ---------- Bedienung ---------- */
const ACT = {
  go: id => { if (id === 'search') query = ''; go(id); if (id === 'search') $('#q').focus(); },
  target: id => { // Auswahl in der Übersicht: Kasten und Eingabefeld wechseln mit
    target = id; fresh.clear(); $('#new').placeholder = hint(sheet(id)); $('#new').setAttribute('aria-label', hint(sheet(id)));
    document.querySelectorAll('#target button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); refresh();
  },
  step: id => { step = +id; fresh.clear(); document.querySelectorAll('.seg button').forEach((b, n) => b.setAttribute('aria-pressed', n === step)); refresh(); },
  tick, edit: id => openEditor(item(id)),
  clear: () => {
    const s = sheet(view), old = split(s).old;
    ask('Endgültig löschen?', `${old.length} früher erledigte ${old.length === 1 ? 'Punkt wird' : 'Punkte werden'} aus „${s.name}“ gelöscht.`, 'Löschen', () => {
      state.items = state.items.filter(i => !old.includes(i)); save(); refresh();
    });
  },
  newsheet: () => sheetForm(), editsheet: () => sheetForm(sheet(view)),
  delsheet: () => {
    const s = sheet(view), n = state.items.filter(i => i.sheet === s.id).length;
    ask(`„${s.name}“ löschen?`, n ? `${n === 1 ? 'Der eine Eintrag' : `Alle ${n} Einträge`} darin ${n === 1 ? 'wird' : 'werden'} auch gelöscht. Das lässt sich nicht rückgängig machen.` : 'Das Sheet ist leer.', 'Löschen', () => {
      state.items = state.items.filter(i => i.sheet !== s.id); state.sheets = state.sheets.filter(x => x !== s);
      if (target === s.id) target = 'tag';
      save(); go('home');
    });
  },
  menu: () => show(`<h2>Erinnerungen und Einsprechen</h2><p>„Erinnere mich“ mit Datum dazuschreiben, und der Punkt landet auch in Apples Erinnerungen.</p>
    <div class="stack gap"><button class="btn ghost" data-act="reminders">${linked() ? 'Verbindung ansehen' : 'Mit Erinnerungen verbinden'}</button><button class="btn ghost" data-act="talk">Einsprechen einrichten</button></div><h2>Sicherung</h2><p>Deine Einträge liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung, damit nichts verloren geht.</p>
    <div class="stack"><button class="btn" data-act="backup">Sicherung speichern</button><button class="btn ghost" data-act="restore">Sicherung zurückholen</button><button class="btn ghost" data-act="close">Schließen</button></div>`),
  backup, restore: () => $('#file').click(),
  close: () => box.close(), yes: () => { const f = yes; yes = null; box.close(); f?.(); },
  edclose: () => { if (!micFinish('#ed', closeEditor)) closeEditor(); },
  edstar: () => { ed.i.star = !ed.i.star; ed.i.edited = Date.now(); keep(); editor.querySelector('[data-act=edstar]').setAttribute('aria-pressed', ed.i.star); },
  eddel: () => { micOff(); const e = ed; ed = null; editor.close(); if (!e.neu) remove(e.i, e.i.text.trim() ? e.i.text : e.before); },
  edmove: id => {
    const s = sheet(id), i = ed.i;
    if (i.sheet === id) return;
    i.sheet = id; i.start = startFor(s, i.due); i.edited = Date.now();
    if (s.type === 'notes') i.done = 0;
    keep(); editor.querySelectorAll('[data-act=edmove]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  },
};
document.addEventListener('click', e => {
  if (e.target === editor) return closeEditor();
  if (e.target === box) return box.close();
  const b = e.target.closest('[data-act]');
  if (b) ACT[b.dataset.act](b.dataset.id);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'add') return add();
  const name = $('#sname').value.trim(), sym = e.target.elements.icon.value, id = e.target.dataset.id;
  if (!name) return;
  if (id) { Object.assign(sheet(id), { name, icon: sym }); save(); box.close(); render(); return; }
  const s = { id: uid(), name, type: e.target.elements.type.value, icon: sym };
  state.sheets.push(s); save(); box.close(); go(s.id);
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'new' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); add(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'new') grow(e.target);
  if (e.target.id === 'q') { query = e.target.value; refresh(); }
});

/* ---------- Start ---------- */
let today = dkey(new Date());
function newDay() { // nach Mitternacht oder beim Zurückkommen auf den neuen Tag umstellen
  if (today === dkey(new Date()) || ed || box.open || mic || $('#new')?.value) return;
  today = dkey(new Date()); fresh.clear(); render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
setInterval(newDay, 30000);
addEventListener('storage', e => { if (e.key === KEY && !ed) { load(); refresh(); } });
const vv = window.visualViewport; // Fenster bleiben über der Handy-Tastatur
const fit = () => { const r = document.documentElement.style; r.setProperty('--vh', vv.height + 'px'); r.setProperty('--vt', vv.offsetTop + 'px'); };
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
