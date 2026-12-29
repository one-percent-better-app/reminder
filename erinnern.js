'use strict';
/* „Erinnere mich …“ verstehen und über einen Kurzbefehl an Apples Erinnerungen übergeben. */
const MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const TAGE = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const ZAHL = { ein: 1, eine: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 };

// null = kein „Erinnere mich“. Sonst { text, due }, due = 0, wenn kein Zeitpunkt genannt ist.
function readReminder(input, plus = 0, now = new Date()) {
  let t = ` ${input.trim()} `;
  const take = re => { // sucht einen Baustein und nimmt ihn aus dem Text
    const m = t.match(new RegExp('\\s' + re + '(?=[\\s,.;:!?])', 'i'));
    if (m) t = t.replace(m[0], ' ');
    return m;
  };
  if (!take('(?:bitte\\s+)?erinnere?\\s+(?:mich|dran|daran)(?:\\s+bitte)?(?:\\s+(?:dran|daran))?')) return null;
  let h = -1, min = 0, day = null, exact = 0, m;
  const at = (add, d = now) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);

  if (m = take(`in\\s+(\\d{1,3}|${Object.keys(ZAHL).join('|')})\\s+(minuten?|stunden?|tag(?:en)?|wochen?)`)) {
    const n = ZAHL[m[1].toLowerCase()] || +m[1], u = m[2][0].toLowerCase();
    if (u === 'm' || u === 's') exact = +now + n * (u === 'm' ? 6e4 : 36e5); else day = at(n * (u === 'w' ? 7 : 1));
  }
  if (m = take('(?:um\\s+)?(\\d{1,2})(?:[:.](\\d\\d))?\\s*uhr(?:\\s+(\\d\\d))?')) { h = +m[1]; min = +(m[2] || m[3] || 0); }
  else if (m = take('um\\s+(\\d{1,2})(?:[:.](\\d\\d))?') || take('(\\d{1,2}):(\\d\\d)')) { h = +m[1]; min = +(m[2] || 0); }
  if (h > 23 || min > 59) h = -1;

  let gone = false;
  const date = (d, mo, y) => {
    const full = y ? (+y < 100 ? 2000 + +y : +y) : now.getFullYear(), x = new Date(full, mo, d);
    if (x.getMonth() !== mo || x.getDate() !== +d) return;
    if (!y && x < at(0)) x.setFullYear(full + 1);
    day = x;
  };
  const wd = take(`(?:am\\s+|nächsten\\s+|diesen\\s+)?(${TAGE.join('|')})(abend)?`);
  if (m = take('(?:am\\s+|den\\s+)?(\\d{1,2})\\.\\s?(\\d{1,2})\\.?(\\d{4}|\\d\\d)?')) date(m[1], m[2] - 1, m[3]);
  else if (m = take(`(?:am\\s+|den\\s+)?(\\d{1,2})\\.?\\s+(${MONATE.join('|')})(?:\\s+(\\d{4}))?`)) date(m[1], MONATE.indexOf(m[2].toLowerCase()), m[3]);
  else if (take('übermorgen')) day = at(2);
  else if (take('morgen')) day = at(1);
  else if (take('heute')) day = at(0);

  const part = take('(?:am\\s+)?(früh|morgens|vormittags?|mittags?|nachmittags?|abends?)');
  const p = part ? part[1].toLowerCase() : wd?.[2] ? 'abend' : '';
  if (p && h < 0) h = /^(früh|morgens)/.test(p) ? 8 : p.startsWith('vor') ? 10 : p.startsWith('mit') ? 12 : p.startsWith('nach') ? 15 : 18;
  else if (/^(abend|nach)/.test(p) && h > 0 && h < 12) h += 12;

  const set = d => { const x = new Date(d); x.setHours(h < 0 ? 9 : h, min, 0, 0); return x; };
  if (wd && !day) {
    day = at((TAGE.indexOf(wd[1].toLowerCase()) - now.getDay() + 7) % 7);
    if (set(day) <= now) day = at(7, day);
  }
  let due = exact;
  if (!due && day) {
    due = +set(day);
    if (due <= now && h < 0 && +day === +at(0)) { const x = new Date(now); x.setHours(x.getHours() + 1, 0, 0, 0); due = +x; }
    gone = due <= now;
  } else if (!due && h >= 0) {
    due = +set(at(plus));
    if (due <= now) due = +set(at(1));
  }
  const text = t.replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s,.;:!?–-]+|[\s,;:–-]+$/g, '').replace(/[,;:.]+([.!?])/g, '$1')
    .replace(/^(?:an|daran|dass)\s+/i, '').trim();
  return { text: text ? text[0].toUpperCase() + text.slice(1) : 'Erinnerung', due: gone ? 0 : due, gone };
}

const dueText = ms => {
  const d = new Date(ms), o = { weekday: 'short', day: 'numeric', month: 'short' };
  if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
  const k = dkey(d), tag = k === dkey(new Date()) ? 'heute' : k === dkey(begin('day', 1)) ? 'morgen' : fmt(d, o);
  return `${tag}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
};
const localISO = (ms, zone) => { // Ortszeit, wie sie Datumsfeld und Kurzbefehl brauchen
  const d = new Date(ms), z = n => String(n).padStart(2, '0'), off = -d.getTimezoneOffset(), a = Math.abs(off);
  return `${dkey(d)}T${z(d.getHours())}:${z(d.getMinutes())}` + (zone ? `:00${off < 0 ? '-' : '+'}${z(a / 60 | 0)}:${z(a % 60)}` : '');
};

/* ---------- Übergabe ---------- */
const LINK = 'klartext-erinnerungen'; // gilt nur für dieses Gerät
const linked = () => localStorage.getItem(LINK) === 'an';
let waiting = null;
let openURL = u => { location.href = u; };
function send(i) {
  if (!linked()) { waiting = i; return setupReminders(); }
  i.sent = i.due; save(); refresh();
  openURL('shortcuts://run-shortcut?name=Reminder-Eintragen&input=text&text='
    + encodeURIComponent(JSON.stringify({ titel: first(i.text), zeit: localISO(i.due, true) })));
}
function setupReminders() {
  show(`<h2>Mit Erinnerungen verbinden</h2>
    <p>Das machst du nur einmal. Danach reicht zum Beispiel: „Mama anrufen morgen 18 Uhr erinnere mich“.</p>
    <ol class="how"><li>Kurzbefehl laden und in der App „Kurzbefehle“ hinzufügen. Den Namen nicht ändern.</li><li>Hier auf „Verbinden“ tippen.</li><li>Beim ersten Mal fragt das iPhone nach Erlaubnis: „Immer erlauben“.</li></ol>
    <div class="stack"><a class="btn ghost" href="Reminder-Eintragen.shortcut" download>Kurzbefehl laden</a><button class="btn" data-act="link">Verbinden</button>
    <button class="btn ghost" data-act="${linked() ? 'unlink' : 'close'}">${linked() ? 'Verbindung ausschalten' : 'Nicht jetzt'}</button></div>`);
}
Object.assign(ACT, {
  link: () => {
    localStorage.setItem(LINK, 'an'); box.close();
    const i = waiting; waiting = null;
    if (i && i.due > Date.now()) send(i); else toast('Verbunden');
  },
  unlink: () => { localStorage.removeItem(LINK); box.close(); toast('Verbindung ist aus'); },
  reminders: () => { waiting = null; setupReminders(); },
  edsend: () => { const { i } = ed; if (!i.text.trim() || i.due <= Date.now()) return toast(i.text.trim() ? 'Der Zeitpunkt ist schon vorbei.' : 'Schreib zuerst einen Text.'); closeEditor(); send(i); },
});
editor.addEventListener('change', e => {
  if (e.target.id !== 'due') return;
  const i = ed.i, s = sheet(i.sheet);
  i.due = +new Date(e.target.value) || 0; i.start = startFor(s, i.due); i.edited = Date.now();
  keep(); drawDue();
});
