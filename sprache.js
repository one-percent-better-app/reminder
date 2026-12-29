'use strict';
/* Einsprechen: Das Mikrofon neben einem Feld schreibt mit. Die Erkennung kommt vom Browser (auf dem iPhone von Apple). */
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let mic = null;       // laufende Aufnahme { rec, field, before, after, on, timer }
// Web-Apps auf dem iPhone-Homebildschirm können oft nicht mitschreiben, teils ohne Fehlermeldung.
// Klappt es nicht, öffnet der Knopf eine Woche lang gleich die Tastatur (mit deren Mikrofon), danach neuer Versuch.
const MIC = 'klartext-mikro';
let micBroken = !Speech || Date.now() - Number(localStorage.getItem(MIC)) < 7 * 864e5;

function drawMics() {
  document.querySelectorAll('[data-act=mic]').forEach(b => {
    const on = !!mic?.on && $(b.dataset.id) === mic.field;
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Aufnahme beenden' : 'Einsprechen');
  });
}
function micOff() { // sofort beenden, danach wird nichts mehr geschrieben
  if (!mic) return;
  const m = mic; mic = null; clearTimeout(m.timer);
  try { m.rec.abort(); } catch { /* war schon aus */ }
  drawMics();
}
function micHelp(field) {
  field.focus();
  toast('Tippe jetzt auf das Mikrofon deiner Tastatur und sprich los.');
}
function micStart(field) {
  micOff();
  if (micBroken) return micHelp(field);
  field.blur(); // Tastatur zu, sie wird beim Sprechen nicht gebraucht
  const rec = new Speech(), at = field.selectionStart ?? field.value.length;
  // Im großen Textfeld an der Schreibmarke weiter, sonst hinten anhängen
  const cut = field.id === 'ed' && at > 0 ? at : field.value.length;
  const m = mic = { rec, field, before: field.value.slice(0, cut), after: field.value.slice(cut), on: true };
  const mine = () => mic === m && field.isConnected && (!field.closest('dialog') || field.closest('dialog').open);
  const fail = () => {
    micBroken = true; localStorage.setItem(MIC, Date.now()); micOff();
    toast('Mitschreiben klappt hier nicht. Tippe noch mal auf das Mikrofon, dann öffnet sich die Tastatur.');
  };
  rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = true;
  const wait = (ms, fn) => { clearTimeout(m.timer); m.timer = setTimeout(() => { if (mic === m) fn(); }, ms); };
  wait(30000, fail); // springt gar nicht an (Zeit für die Frage nach der Erlaubnis lassen)
  rec.onaudiostart = () => wait(10000, fail); // nimmt auf, liefert aber nichts
  rec.onresult = e => {
    clearTimeout(m.timer);
    if (!mine()) return micOff();
    const said = [...e.results].map(r => r[0].transcript.trim()).filter(Boolean).join(' ');
    if (!said) return;
    const gap = m.before && !/\s$/.test(m.before) ? ' ' : '', tail = m.after && !/^\s/.test(m.after) ? ' ' : '';
    const big = !m.before.trim() ? said[0].toUpperCase() + said.slice(1) : said;
    const max = field.maxLength > 0 ? field.maxLength : Infinity;
    field.value = (m.before + gap + big + tail + m.after).slice(0, max);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (!m.after) field.scrollTop = field.scrollHeight;
  };
  rec.onerror = e => {
    if (mic !== m) return;
    if (e.error === 'service-not-allowed' || e.error === 'language-not-supported') return fail();
    const msg = { 'not-allowed': 'Das Mikrofon ist nicht erlaubt. Erlaube es in den Einstellungen.', network: 'Zum Einsprechen brauchst du gerade Internet.', 'no-speech': 'Ich habe nichts gehört. Tippe noch mal auf das Mikrofon.', 'audio-capture': 'Ich finde kein Mikrofon.' }[e.error];
    micOff(); if (msg) toast(msg);
  };
  rec.onend = () => { if (mic === m) { clearTimeout(m.timer); mic = null; drawMics(); } };
  drawMics();
  try { rec.start(); } catch { fail(); }
}
ACT.mic = sel => {
  const field = $(sel);
  if (!mic?.on || mic.field !== field) return micStart(field);
  mic.on = false; clearTimeout(mic.timer); // die letzten Worte kommen noch nach
  try { mic.rec.stop(); } catch { micOff(); }
  drawMics();
};
// Wer selbst weitertippt, beendet die Aufnahme. Sonst würde das Getippte überschrieben.
document.addEventListener('input', e => { if (e.isTrusted && mic && e.target === mic.field) micOff(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) micOff(); });
box.addEventListener('close', micOff);
editor.addEventListener('close', () => { if (!editor.open) micOff(); });
