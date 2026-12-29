'use strict';
/* Einsprechen: Das Mikrofon neben einem Feld nimmt auf, danach wird die Aufnahme in Text umgewandelt.
   Umgewandelt wird bei Groq, über eine eigene Zwischenstelle bei Supabase (server/einsprechen). */
const TALK_URL = 'https://ywbkeoamebriikwabzif.supabase.co/functions/v1/einsprechen';
const CODE = 'klartext-code'; // Zugangscode, liegt nur auf diesem Gerät
const MAX_TALK = 5 * 60e3;
let mic = null; // { field, sel, phase: 'start' | 'rec' | 'send', stream, rec, then, timer }
localStorage.removeItem('klartext-mikro'); // Rest der ersten Fassung

function drawMics() {
  document.querySelectorAll('[data-act=mic]').forEach(b => {
    const mine = mic && $(b.dataset.id) === mic.field, p = mine ? mic.phase : '';
    b.setAttribute('aria-pressed', p === 'rec'); b.setAttribute('aria-busy', p === 'start' || p === 'send');
    b.setAttribute('aria-label', p === 'rec' ? 'Aufnahme beenden' : p === 'send' ? 'Wird umgewandelt' : 'Einsprechen');
  });
}
const release = m => { clearTimeout(m.timer); m.stream?.getTracks().forEach(t => t.stop()); };
function micOff() { // Aufnahme verwerfen
  if (!mic) return;
  const m = mic; mic = null;
  if (m.rec?.state === 'recording') m.rec.stop();
  release(m); drawMics();
}
function micEnd() { // Aufnahme beenden und umwandeln
  if (mic?.phase !== 'rec') return;
  clearTimeout(mic.timer); mic.phase = 'send'; drawMics(); mic.rec.stop();
}
// Wer während der Aufnahme schon auf „Plus“ oder „Fertig“ tippt: erst umwandeln, dann weitermachen
function micFinish(sel, then) {
  if (!mic || mic.sel !== sel || mic.phase === 'start') return false;
  mic.then = then; micEnd(); return true;
}
async function micStart(sel) {
  micOff();
  if (!localStorage.getItem(CODE)) return talkSetup();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Dieser Browser kann nicht aufnehmen.');
  const field = $(sel), m = mic = { field, sel, phase: 'start' };
  field.blur(); drawMics();
  try { m.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) {
    if (mic !== m) return;
    micOff();
    return toast(e.name === 'NotAllowedError' ? 'Das Mikrofon ist nicht erlaubt. Erlaube es in den Einstellungen.' : 'Ich finde kein Mikrofon.');
  }
  if (mic !== m) return release(m);
  const type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = [];
  try {
    m.rec = new MediaRecorder(m.stream, { mimeType: type, audioBitsPerSecond: 48000 });
    m.rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    m.rec.onstop = () => {
      release(m);
      if (mic !== m) return;
      m.phase = 'send'; drawMics();
      m.blob = new Blob(parts, { type: (m.rec.mimeType || type || 'audio/mp4').split(';')[0] });
      transcribe(m);
    };
    m.rec.start();
  } catch { micOff(); return toast('Die Aufnahme hat nicht geklappt.'); }
  m.phase = 'rec'; m.timer = setTimeout(micEnd, MAX_TALK); drawMics();
}
async function transcribe(m) {
  let status = 0, d = {};
  try {
    const r = await fetch(TALK_URL, {
      method: 'POST', body: m.blob, signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': m.blob.type, 'x-code': encodeURIComponent(localStorage.getItem(CODE) || '') },
    });
    status = r.status; d = await r.json();
  } catch { /* offline oder Zeit abgelaufen: status bleibt 0 */ }
  if (mic !== m) return;
  mic = null; drawMics();
  if (status === 200 && typeof d.text === 'string') {
    if (!d.text) return toast('Ich habe nichts gehört. Versuch es noch mal.');
    if (!m.field.isConnected) return;
    write(m.field, d.text); m.then?.(); return;
  }
  if (status === 401) { localStorage.removeItem(CODE); return talkSetup('Der Code stimmt nicht. Gib ihn bitte noch mal ein.'); }
  const again = () => { micOff(); if (!m.field.isConnected) return; m.then = null; mic = m; drawMics(); transcribe(m); };
  toast({ 0: 'Zum Umwandeln brauchst du Internet.', 429: 'Die Gratis-Menge ist gerade aufgebraucht. Versuch es später.', 503: 'Das Einsprechen ist noch nicht fertig eingerichtet.', 413: 'Die Aufnahme ist zu lang.' }[status]
    || 'Das Umwandeln hat nicht geklappt.', again, 'Nochmal', 20000);
}
function write(f, text) {
  // Kurze Einträge ohne Punkt am Ende: „Fußball kaufen“ statt „Fußball kaufen.“
  if (f.id !== 'ed' && !/[.!?]\s/.test(text)) text = text.replace(/\.$/, '');
  const cut = f.id === 'ed' && f.selectionStart > 0 ? f.selectionStart : f.value.length;
  const a = f.value.slice(0, cut), b = f.value.slice(cut);
  const head = a + (a && !/\s$/.test(a) ? ' ' : '') + text;
  f.value = (head + (b && !/^\s/.test(b) ? ' ' : '') + b).slice(0, f.maxLength > 0 ? f.maxLength : undefined);
  if (f.id === 'ed') f.setSelectionRange(head.length, head.length);
  f.dispatchEvent(new Event('input', { bubbles: true }));
  if (!b) f.scrollTop = f.scrollHeight;
}
function talkSetup(note) {
  if (editor.open) closeEditor();
  show(`<h2>Einsprechen einrichten</h2><p>${note || 'Das machst du auf jedem Gerät nur einmal. Gib den Zugangscode ein, den du dir bei Supabase ausgedacht hast.'}</p>
    <label class="lbl" for="scode">Zugangscode</label><input id="scode" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="tip">Deine Aufnahme geht zum Umwandeln an den Dienst Groq. Die App speichert sie nicht.</p>
    <div class="act"><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="talksave">Speichern</button></div>`);
}
Object.assign(ACT, {
  mic: sel => {
    if (mic && mic.sel === sel && mic.field.isConnected) { if (mic.phase === 'rec') micEnd(); return; }
    micStart(sel);
  },
  talk: () => talkSetup(),
  talksave: () => {
    const c = $('#scode').value.trim();
    if (!c) return $('#scode').focus();
    localStorage.setItem(CODE, c); box.close(); toast('Gespeichert. Tippe jetzt auf das Mikrofon.');
  },
});
document.addEventListener('visibilitychange', () => { if (document.hidden) micEnd(); });
box.addEventListener('close', () => { if (mic?.sel === '#sname') micOff(); });
