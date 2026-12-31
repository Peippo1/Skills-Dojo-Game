// The dojo: screens, bouts, drawing and saving.
import * as R from './rules.js';
import { QUESTIONS, HALLS, SOURCES } from './questions.js';
import * as art from './art.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id), canvas = $('game'), g = canvas.getContext('2d'), panel = $('panel'), hud = $('hud'), screen = $('screen');
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, SAVE_KEY = 'skills-dojo-v1', IDS = Object.keys(HALLS);
const PATHS = { everyday: ['Everyday path', 'Using AI well at work. No jargon and no code.'], builder: ['Builder path', 'For people who build with Claude or are revising for the courses.'] };
const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

// ---------- State ----------

const freshPath = () => ({ cleared: [], log: {}, points: 0, black: false, bestExam: 0 });
/** Saved progress. The log keeps each person's FIRST answer, because that is what shows what they knew. */
let save = { path: null, everyday: freshPath(), builder: freshPath() };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = { path: s.path, everyday: { ...freshPath(), ...s.everyday }, builder: { ...freshPath(), ...s.builder } }; } catch { /* No saved game, or storage is blocked. */ }
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Play on without saving. */ } };
const me = () => save[save.path], belt = () => (save.path ? R.beltFor(me().cleared.length, me().black) : 0);

let mode = 'cover', picked = 0, bout = null, exam = null, hall = null, current = null, time = 0, hitFoe = 0, hitMe = 0, W = 240, H = 192, pictures = {};

// ---------- Building the panel ----------

function el(tag, cls = '', text = '') { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== '') n.textContent = text; return n; }
function button(label, go, o = {}) {
  const b = el('button', `${o.main ? 'main' : ''} ${o.cls || ''}`.trim()); if (o.num) b.append(el('span', 'num', o.num));
  const t = el('span', 'grow', label); if (o.note) t.append(el('small', '', o.note)); b.append(t);
  b.disabled = !!o.off; if (o.on !== undefined) b.setAttribute('aria-pressed', o.on); b.onclick = () => { sound.unlock(); go(b); }; return b;
}
const box = (cls, ...kids) => { const d = el('div', cls); d.append(...kids); return d; };
/** Replaces the panel. Focus goes to the panel so that screen readers and keys start in the right place. */
function show(...kids) { panel.replaceChildren(...kids); panel.scrollTop = 0; if (innerWidth <= 760) scrollTo(0, 0); panel.focus({ preventScroll: true }); drawHud(); }
function setMode(m) { mode = m; document.body.className = m; resize(); }

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[1-9]$/.test(e.key)) { const all = panel.querySelectorAll('[data-key]'); all[+e.key - 1]?.click(); }
  if (e.key === 'Enter' && document.activeElement === panel) panel.querySelector('.main:not(:disabled)')?.click();
});

function drawHud() {
  hud.replaceChildren(); screen.querySelectorAll('.hall').forEach((n) => n.remove());
  if (mode === 'bout' && bout) {
    const foe = box('chip', el('span', '', HALLS[hall].foe)), bar = el('div', 'bar'), i = el('i'); i.style.width = `${(bout.queue.length / bout.total) * 100}%`; bar.append(i); foe.append(bar);
    const h = el('span', 'chip', '♥'.repeat(Math.max(0, bout.hearts)) + '♡'.repeat(R.HEARTS - Math.max(0, bout.hearts))); h.setAttribute('aria-label', `${bout.hearts} hearts left`);
    hud.append(foe, h, el('span', 'chip', `${bout.points} pts`)); return;
  }
  if (mode === 'bout' && exam) { hud.append(el('span', 'chip', `Question ${Math.min(exam.at + 1, exam.ids.length)} of ${exam.ids.length}`)); return; }
  if (mode === 'map') hud.append(el('span', 'chip', `${R.BELTS[belt()][0]} belt`), el('span', 'chip', `${me().points} pts`));
  const m = button(sound.muted ? 'Sound off' : 'Sound on', () => { sound.setMuted(!sound.muted); drawHud(); }); hud.append(m);
  if (mode === 'map') [...IDS, 'exam'].forEach((id, n) => {
    const b = el('button', `hall ${id === 'exam' ? (me().black ? 'done' : '') : me().cleared.includes(id) ? 'done' : ''}`, id === 'exam' ? 'Black belt test' : HALLS[id].name);
    b.style.left = `${art.PATH[n][0]}%`; b.style.top = `${art.PATH[n][1]}%`; b.disabled = id === 'exam' && me().cleared.length < IDS.length; b.setAttribute('aria-pressed', n === picked); b.onclick = () => { picked = n; mapScreen(); }; screen.append(b);
  });
}

// ---------- Cover and map ----------

function coverScreen() {
  setMode('cover'); sound.play('');
  show(el('h1', '', 'Skills Dojo'), el('p', '', 'Six halls. Six bad habits. Beat each one with good judgement about working with AI, and earn your belts on the way up the mountain.'),
    box('opts', ...Object.entries(PATHS).map(([id, [name, note]]) => button(name, () => { save.path = id; store(); picked = Math.max(0, IDS.findIndex((h) => !me().cleared.includes(h))); sound.play('calm'); mapScreen(); }, { main: id === (save.path || 'everyday'), note: `${note}${save[id].cleared.length ? ` ${save[id].cleared.length} of 6 halls done.` : ''}` }))),
    el('p', 'hint', 'Your progress stays in this browser. Nobody else can see it unless you share it.'));
}

const ofHall = (id) => QUESTIONS.filter((q) => q.path === save.path && q.hall === id && !q.exam);
function mapScreen() {
  bout = exam = null; setMode('map'); sound.play('calm');
  const id = [...IDS, 'exam'][picked], left = IDS.length - me().cleared.length;
  const go = id === 'exam'
    ? [el('h2', '', 'Black belt test'), el('p', '', `The Black Box asks ${R.EXAM_SIZE} questions, and most are new. You get one try at each and need ${R.EXAM_PASS} right.${me().bestExam ? ` Your best so far is ${me().bestExam}.` : ''}`), button(me().black ? 'Take it again' : 'Face the Black Box', startExam, { main: true })]
    : [el('h2', '', HALLS[id].name), el('p', '', HALLS[id].about), button(me().cleared.includes(id) ? `Rematch with ${HALLS[id].foe}` : `Face ${HALLS[id].foe}`, () => startBout(id), { main: true, note: `${ofHall(id).length} questions` })];
  show(...go, el('p', 'hint', left ? `Clear ${left} more ${left === 1 ? 'hall' : 'halls'} to unlock the black belt test. You can go in any order.` : me().black ? 'You’re a black belt. Rematches are open whenever you like.' : 'Every hall is clear. The summit is open.'),
    box('two', button('My results', resultsScreen, { off: !Object.keys(me().log).length }), button('Change path', coverScreen)));
}

// ---------- Bouts and the test ----------

function startBout(id) {
  hall = id; exam = null; hitFoe = hitMe = 0; bout = R.startBout(R.shuffle(ofHall(id).map((q) => q.id))); setMode('bout'); sound.play('bout');
  show(el('h2', '', HALLS[id].foe), el('p', '', HALLS[id].intro), el('p', '', 'Answer correctly to land a hit. If you miss, you lose a heart and that question comes back later.'), button('Bow and begin', ask, { main: true }));
}
function startExam() {
  hall = 'exam'; bout = null; hitFoe = hitMe = 0; exam = { ids: R.drawExam(QUESTIONS, save.path, me().log), at: 0, right: 0 }; setMode('bout'); sound.play('bout');
  show(el('h2', '', 'The Black Box'), el('p', '', 'Nobody knows how it works, and it likes it that way. Show it that you know what you’re doing.'), button('Bow and begin', ask, { main: true }));
}

function ask() {
  const q = byId[bout ? bout.queue[0] : exam.ids[exam.at]]; let given = null;
  const sure = button('I’m sure', () => settle(q, given, true), { main: true, off: true, note: bout ? 'Strike: 20 points' : '' }), unsure = button('Not sure', () => settle(q, given, false), { off: true, note: bout ? 'Jab: 10 points' : '' });
  const ready = (value) => { given = value; sure.disabled = unsure.disabled = value === null; };
  const area = el('div', 'opts'); let hint;
  const choose = (list) => list.map((t, n) => { const b = button(t.text, () => { area.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); ready(t.value); }, { num: n + 1, on: false }); b.dataset.key = ''; return b; });
  if (q.kind === 'pick') { hint = 'Pick the best answer.'; area.append(...choose(R.shuffle(q.options.map(([text], value) => ({ text, value }))))); }
  if (q.kind === 'spot') { hint = 'Tap the line with the problem.'; area.classList.add('code'); area.append(...choose(q.lines.map((text, value) => ({ text, value })))); }
  if (q.kind === 'order') {
    hint = 'Tap them in order. Tap one again to undo it.'; const chosen = [];
    let mixed; do mixed = R.shuffle(q.steps.map((text, value) => ({ text, value }))); while (mixed.every((t, i) => t.value === i));
    const list = mixed.map((t) => { const b = button(t.text, () => { const at = chosen.indexOf(t.value); if (at < 0) chosen.push(t.value); else chosen.splice(at, 1); list.forEach((x, i) => { const p = chosen.indexOf(mixed[i].value); x.querySelector('.num').textContent = p < 0 ? '' : p + 1; x.setAttribute('aria-pressed', p >= 0); }); ready(chosen.length === mixed.length ? [...chosen] : null); }, { num: ' ', on: false }); b.dataset.key = ''; return b; }); area.append(...list);
  }
  if (q.kind === 'sort') {
    hint = 'Choose a place for each one.'; const chosen = q.items.map(() => null);
    for (const i of R.shuffle(q.items.map((_, n) => n))) { const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', q.items[i][0]); q.buckets.forEach((name, n) => { const b = el('button', '', name); b.setAttribute('aria-pressed', false); b.onclick = () => { chosen[i] = n; [...seg.children].forEach((x) => x.setAttribute('aria-pressed', x === b)); ready(chosen.includes(null) ? null : [...chosen]); }; seg.append(b); }); area.append(box('item', el('span', '', q.items[i][0]), seg)); }
  }
  current = q; const title = el('p', 'q', q.q);
  show(title, el('p', 'hint', hint), area, box('two', sure, unsure));
}

/** Shows the right answer in the same shape as the question. */
function rightAnswer(q) {
  if (q.kind === 'pick') return el('p', '', `Best answer: ${q.options[0][0]}`);
  if (q.kind === 'spot') return el('p', '', `The line was: “${q.lines[q.answer]}”`);
  const list = el(q.kind === 'order' ? 'ol' : 'ul'); (q.kind === 'order' ? q.steps : q.items.map(([t, b]) => `${t}: ${q.buckets[b]}`)).forEach((t) => list.append(el('li', '', t))); return list;
}

function settle(q, given, sure) {
  const right = R.mark(q, given); me().log[q.id] ||= { right, sure }; let praise = '';
  if (bout) { bout = R.answerBout(bout, right, sure); me().points += bout.earned; praise = right && bout.earned ? ` +${bout.earned}` : ''; } else { exam.at++; if (right) { exam.right++; me().points += 20; } }
  if (right) { hitFoe = 0.5; sound.sfx('zing'); } else { hitMe = 0.5; sound.sfx('flop'); } store();
  const v = box(`verdict ${right ? 'right' : 'wrong'}`, el('h2', '', right ? (sure ? `Clean hit!${praise}` : `You did know it.${praise}`) : sure ? 'Blocked! That one’s a blind spot.' : 'Blocked!'));
  if (!right) { if (q.kind === 'pick' && q.options[given][1]) v.append(el('p', '', q.options[given][1])); v.append(rightAnswer(q)); }
  const [name, url] = SOURCES[q.src], src = el('p', 'src', 'Read more: '), a = el('a', '', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; src.append(a);
  const state = bout ? R.boutState(bout) : exam.at >= exam.ids.length ? 'done' : 'on';
  show(v, el('p', '', q.why), src, button(state === 'on' ? 'Next' : 'Finish', { on: ask, won: winBout, lost: loseBout, done: endExam }[state], { main: true }));
}

function loseBout() {
  bout = { ...bout, hearts: R.HEARTS }; const n = bout.queue.length;
  show(el('h2', '', 'Take a breath'), el('p', '', `You’re out of hearts, but nothing’s lost. ${HALLS[hall].foe} has ${n} ${n === 1 ? 'question' : 'questions'} left, and you’ve now seen the reasoning behind the ones you missed.`), box('two', button('Get back up', ask, { main: true }), button('Back to the map', mapScreen)));
}
function winBout() {
  const before = belt(), first = !me().cleared.includes(hall); if (first) me().cleared.push(hall); store(); sound.play(''); sound.sfx('level');
  const mine = ofHall(hall), known = mine.filter((q) => me().log[q.id]?.right).length; bout.gone = true;
  show(el('h2', '', `${HALLS[hall].name} is clear`), el('p', '', HALLS[hall].beaten), el('p', '', `The first time you saw them, you got ${known} of ${mine.length} right. You earned ${bout.points} points in this bout.`),
    ...(belt() > before ? [box('verdict right', el('h2', '', `${R.BELTS[belt()][0]} belt!`), el('p', '', belt() === 6 ? 'One left. The black belt test is open at the summit.' : 'Pip ties it on and tries not to look too pleased.'))] : []),
    button('Back to the map', () => { const n = IDS.findIndex((h) => !me().cleared.includes(h)); picked = n < 0 ? 6 : n; mapScreen(); }, { main: true }));
}
function endExam() {
  const pass = exam.right >= R.EXAM_PASS, had = me().black; me().black ||= pass; me().bestExam = Math.max(me().bestExam, exam.right); store(); sound.play(''); sound.sfx(pass ? 'level' : 'fair'); exam.gone = pass;
  show(el('h2', '', pass ? (had ? 'Still a black belt' : 'Black belt!') : 'Not this time'), el('p', '', `You got ${exam.right} of ${exam.ids.length}. ${pass ? 'The Black Box opens. Inside is a small note that reads: “Keep checking.”' : `You need ${R.EXAM_PASS}. Your results show which halls to revisit, and next time the test will mix in questions you’ve missed.`}`),
    box('two', button('My results', resultsScreen, { main: true }), button('Back to the map', mapScreen)));
}

// ---------- Results ----------

function resultsScreen() {
  bout = exam = null; setMode('map'); const r = R.report(QUESTIONS, IDS, save.path, me().log), pct = r.total ? Math.round((r.right / r.total) * 100) : 0;
  const rows = r.halls.map(({ hall: h, right, total }) => { const bar = el('div', 'bar'), i = el('i'); i.style.width = total ? `${(right / total) * 100}%` : '0'; bar.append(i); return box('row', el('span', '', HALLS[h].name), bar, el('b', '', total ? `${right}/${total}` : '–')); });
  const group = (title, note, list) => { if (!list.length) return []; const ul = el('ul'); list.forEach((q) => ul.append(el('li', '', `${q.skill} (${HALLS[q.hall].name})`))); return [el('h3', '', title), el('p', 'hint', note), ul]; };
  const names = (l) => l.map((q) => q.skill).join(', ') || 'none';
  const text = `Skills Dojo, ${PATHS[save.path][0]}: ${R.BELTS[belt()][0]} belt. Right first time: ${r.right} of ${r.total}.\nSure but wrong: ${names(r.blindSpots)}.\nTo learn: ${names(r.gaps)}.\nRight but unsure: ${names(r.shaky)}.`;
  show(el('h2', '', `${R.BELTS[belt()][0]} belt, ${PATHS[save.path][0].toLowerCase()}`), el('p', '', `You got ${r.right} of ${r.total} right first time (${pct}%). Rematches don’t change this, so it shows what you knew before the dojo taught you.`), box('opts', ...rows),
    ...group('Start here: sure but wrong', 'These matter most, because you wouldn’t have thought to check.', r.blindSpots), ...group('Still to learn', 'You missed these, and you suspected you might.', r.gaps), ...group('Trust yourself more', 'You were right, but not sure.', r.shaky),
    el('p', 'hint', 'This is a training game, not a formal assessment or official exam practice.'),
    box('two', button('Back to the map', mapScreen, { main: true }), button('Copy my results', async (b) => { try { await navigator.clipboard.writeText(text); b.querySelector('.grow').textContent = 'Copied'; } catch { const t = el('p', '', text); t.style.whiteSpace = 'pre-wrap'; b.replaceWith(t); } })),
    button('Start this path again', (b) => { if (b.dataset.sureNow) { save[save.path] = freshPath(); store(); picked = 0; mapScreen(); } else { b.dataset.sureNow = '1'; b.querySelector('.grow').textContent = 'Tap again to erase this path’s progress'; } }));
}

// ---------- Drawing ----------

const picture = (key, make) => (pictures[key] ||= make());
const foeArt = (id) => picture(`foe-${id}`, () => art.foe(id)), pipArt = (pose, f) => picture(`pip-${pose}${f}-${belt()}`, () => art.pip(pose, f, R.BELTS[belt()][1]).cv);
const stand = (img, x, y, k = 1, back = false) => { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(back ? -k : k, k); g.drawImage(img, -Math.floor(img.width / 2), -img.height); g.restore(); };

function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; const idle = Math.floor(time * 1.6) % 2;
  if (mode === 'cover') { g.drawImage(picture(`cover-${W}-${H}`, () => art.cover(W, H)), 0, 0); stand(pipArt('stand', idle), W / 2, H - 9, 1); return; }
  if (mode === 'map') { const lit = me().cleared.length === IDS.length ? 7 : 6; g.drawImage(picture(`map-${W}-${H}-${lit}`, () => art.mountain(W, H, lit)), 0, 0); const [x, y] = art.PATH[picked]; stand(pipArt('stand', idle), (x * W) / 100 + 25, (y * H) / 100 + 2); return; }
  g.drawImage(picture(`room-${hall}-${W}-${H}`, () => art.room(hall, W, H)), 0, 0);
  const k = H > 150 && W > 200 ? 2 : 1.5, floor = H * 0.9, gone = bout?.gone || exam?.gone, foeX = W - 34 * k, pipX = 26 * k;
  g.fillStyle = 'rgba(40,40,30,.28)'; for (const [x, y, r] of [[foeX, floor - 12, 30 * k], [pipX, floor, 17 * k]]) { g.beginPath(); g.ellipse(x, y, r, 5, 0, 0, 7); g.fill(); }
  const flash = (t) => t > 0 && Math.floor(time * 16) % 2;
  if (!flash(hitFoe)) stand(foeArt(hall), foeX + (hitFoe > 0 && !CALM ? 6 : 0), floor - 10 + (CALM ? 0 : Math.round(Math.sin(time * 3))) + (gone ? 0 : 0), k, gone);
  const lunge = hitFoe > 0.2 && !CALM; if (!flash(hitMe)) stand(pipArt(lunge ? 'jump' : 'stand', idle), pipX + (lunge ? W * 0.26 : 0) - (hitMe > 0 && !CALM ? 6 : 0), floor + 2 - (lunge ? 14 : 0), k);
}

function resize() {
  const w = screen.clientWidth, h = screen.clientHeight; if (!w || !h) return; const k = mode === 'bout' ? Math.max(1.4, h / 150) : Math.max(1.4, Math.min(w / 230, h / 210));
  W = Math.max(150, Math.round(w / k)); H = Math.max(100, Math.round(h / k)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } draw();
}
addEventListener('resize', resize);
let last = 0; function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt; hitFoe = Math.max(0, hitFoe - dt); hitMe = Math.max(0, hitMe - dt); draw(); requestAnimationFrame(frame); }

coverScreen(); requestAnimationFrame(frame);
/** Read-only view for the automated play-through test. */
window.dojo = { get state() { return { mode, save, bout, exam, id: current?.id }; } };
