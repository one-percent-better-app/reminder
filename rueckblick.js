'use strict';
/* Rückblick: was in einer Woche geschafft wurde. Sonntags und montags steht er bei „Heute“ weiter oben. */
let back = 0; // 0 = diese Woche, -1 = letzte Woche
const reviewDay = () => [0, 1].includes(new Date().getDay());
const reviewTile = () => `<button class="tile review" data-act="review">${icon('back')}<span><strong>Rückblick</strong><small>${new Date().getDay() === 1 ? 'Das hast du letzte Woche geschafft' : 'Das hast du diese Woche geschafft'}</small></span></button>`;
const vReview = () => `<header><button class="back" data-act="go" data-id="home" aria-label="Zurück zu Heute">${icon('back')}</button><div><p class="when" id="when"></p><h1>Rückblick</h1></div></header>
  <div class="dock seg" role="group" aria-label="Woche"><button data-act="week" data-id="-1">Woche davor</button><button data-act="week" data-id="1" id="later">Woche danach</button></div><div id="body"></div>`;
function review() {
  const wk = { period: 'week' }, a = begin('week', back), b = begin('week', back + 1);
  $('#when').textContent = when(wk, back); $('#later').disabled = back >= 0;
  const inside = ms => ms >= a && ms < b;
  const done = state.items.filter(i => inside(i.done)).sort((x, y) => x.done - y.done);
  const notes = state.items.filter(i => sheet(i.sheet).type === 'notes' && inside(i.made));
  const days = [...Array(7)].map((_, n) => { const d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + n); return { d, l: done.filter(i => dkey(new Date(i.done)) === dkey(d)) }; });
  const strip = `<div class="week">${days.map(x => `<div class="${x.l.length ? 'on' : ''}"><small>${fmt(x.d, { weekday: 'short' })}</small><b>${x.l.length}</b></div>`).join('')}</div>`;
  const still = back === 0 ? open(split(sheet('woche')).now) : 0;
  return `<p class="sum"><b>${done.length}</b> ${done.length === 1 ? 'Punkt' : 'Punkte'} geschafft</p>${strip}
    ${notes.length || still ? `<p class="facts">${[notes.length ? `${notes.length} neue ${notes.length === 1 ? 'Notiz' : 'Notizen'}` : '', still ? `${still} ${still === 1 ? 'Punkt' : 'Punkte'} für diese Woche noch offen` : ''].filter(Boolean).join(', ')}</p>` : ''}
    ${done.length ? days.filter(x => x.l.length).map(x => `<h2 class="day">${fmt(x.d, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><ul class="did">${x.l.map(i => `<li>${icon('check')}<span>${esc(first(i.text))}</span>${i.sheet === 'tag' ? '' : `<small>${esc(sheet(i.sheet).name)}</small>`}</li>`).join('')}</ul>`).join('')
      : '<p class="empty">In dieser Woche ist noch nichts abgehakt.</p>'}`;
}
Object.assign(ACT, {
  review: () => { back = new Date().getDay() === 1 ? -1 : 0; go('rueckblick'); },
  week: n => { back = Math.min(0, back + +n); refresh(); main.scrollTop = 0; },
});
