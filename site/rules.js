// Pure game rules: no DOM and no canvas, so they run in Node. Randomness is passed in.

export const HEARTS = 3;
export const EXAM_SIZE = 10;
export const EXAM_PASS = 8;
export const BELTS = [['White', '#fffaf0'], ['Yellow', '#ffd23f'], ['Orange', '#f58a2c'], ['Green', '#3fae6a'], ['Blue', '#3f86e0'], ['Purple', '#9a5cd0'], ['Brown', '#8a5230'], ['Black', '#1b1830']];

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Marks an answer. What `given` holds depends on the kind of question:
 * pick and spot: the chosen index. order: indexes in the chosen order. sort: a bucket index per item.
 */
export function mark(question, given) {
  switch (question.kind) {
    case 'pick': return given === 0;
    case 'spot': return given === question.answer;
    case 'order': return given.length === question.steps.length && given.every((step, i) => step === i);
    case 'sort': return question.items.every(([, bucket], i) => given[i] === bucket);
    default: throw new Error(`Unknown question kind: ${question.kind}`);
  }
}

/** A training bout. Every question must be answered correctly, so misses come round again. */
export const startBout = (ids) => ({ queue: [...ids], total: ids.length, hearts: HEARTS, points: 0, streak: 0, tried: [] });

export function answerBout(bout, right, sure) {
  const [id, ...rest] = bout.queue, first = !bout.tried.includes(id);
  const earned = !right ? 0 : first ? (sure ? 20 : 10) : 5;
  return {
    ...bout, queue: right ? rest : [...rest, id], hearts: bout.hearts - (right ? 0 : 1), points: bout.points + earned,
    streak: right ? bout.streak + 1 : 0, tried: first ? [...bout.tried, id] : bout.tried, earned, first,
  };
}
export const boutState = (b) => (b.queue.length === 0 ? 'won' : b.hearts <= 0 ? 'lost' : 'on');

/** The black belt test: all the held-back questions, topped up with ones this person got wrong first time. */
export function drawExam(questions, path, log, rnd = Math.random) {
  const mine = questions.filter((q) => q.path === path), held = mine.filter((q) => q.exam);
  const rest = shuffle(mine.filter((q) => !q.exam), rnd).sort((a, b) => Number(log[a.id]?.right ?? true) - Number(log[b.id]?.right ?? true));
  return shuffle([...held, ...rest.slice(0, EXAM_SIZE - held.length)], rnd).map((q) => q.id);
}

export const beltFor = (cleared, black) => (black ? 7 : Math.min(6, cleared));

/** Turns first answers into a report. `log` maps question id to { right, sure }. */
export function report(questions, halls, path, log) {
  const mine = questions.filter((q) => q.path === path && log[q.id]);
  const by = (test) => mine.filter((q) => test(log[q.id]));
  return {
    halls: halls.map((hall) => { const a = mine.filter((q) => q.hall === hall); return { hall, right: a.filter((q) => log[q.id].right).length, total: a.length }; }),
    right: by((l) => l.right).length, total: mine.length,
    blindSpots: by((l) => !l.right && l.sure), gaps: by((l) => !l.right && !l.sure), shaky: by((l) => l.right && !l.sure),
  };
}
