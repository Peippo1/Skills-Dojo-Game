import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../site/rules.js';
import { QUESTIONS, HALLS, SOURCES } from '../site/questions.js';

const halls = Object.keys(HALLS), paths = ['everyday', 'builder'], of = (p, h, exam) => QUESTIONS.filter((q) => q.path === p && q.hall === h && !!q.exam === exam);

test('marking: each kind of question accepts only the right answer', () => {
  assert.ok(R.mark({ kind: 'pick' }, 0) && !R.mark({ kind: 'pick' }, 1));
  assert.ok(R.mark({ kind: 'spot', answer: 2 }, 2) && !R.mark({ kind: 'spot', answer: 2 }, 0));
  const order = { kind: 'order', steps: ['a', 'b', 'c'] }; assert.ok(R.mark(order, [0, 1, 2]) && !R.mark(order, [1, 0, 2]) && !R.mark(order, [0, 1]));
  const sort = { kind: 'sort', items: [['x', 1], ['y', 0]] }; assert.ok(R.mark(sort, [1, 0]) && !R.mark(sort, [1, 1]));
  assert.throws(() => R.mark({ kind: 'essay' }, 0));
});
test('a missed question comes back, and the bout is only won when every one is right', () => {
  let b = R.startBout(['a', 'b']); b = R.answerBout(b, false, true); assert.deepEqual(b.queue, ['b', 'a']); assert.equal(b.hearts, 2);
  b = R.answerBout(b, true, true); assert.equal(R.boutState(b), 'on'); b = R.answerBout(b, true, true); assert.equal(R.boutState(b), 'won');
  assert.equal(b.points, 25); // 20 for a sure hit, 5 for a second try
});
test('three misses end the bout', () => { let b = R.startBout(['a']); for (let i = 0; i < 3; i++) b = R.answerBout(b, false, false); assert.equal(R.boutState(b), 'lost'); });
test('the black belt test holds back unseen questions and tops up with misses', () => {
  for (const path of paths) {
    const missed = QUESTIONS.filter((q) => q.path === path && !q.exam).slice(0, 4), log = Object.fromEntries(QUESTIONS.map((q) => [q.id, { right: !missed.includes(q), sure: true }]));
    const ids = R.drawExam(QUESTIONS, path, log); assert.equal(new Set(ids).size, R.EXAM_SIZE); for (const q of missed) assert.ok(ids.includes(q.id)); assert.equal(ids.filter((id) => QUESTIONS.find((q) => q.id === id).exam).length, 6);
  }
});
test('the report separates blind spots, gaps and shaky knowledge', () => {
  const [a, b, c, d] = QUESTIONS.filter((q) => q.path === 'everyday'), r = R.report(QUESTIONS, halls, 'everyday', { [a.id]: { right: false, sure: true }, [b.id]: { right: false, sure: false }, [c.id]: { right: true, sure: false }, [d.id]: { right: true, sure: true } });
  assert.deepEqual([r.blindSpots, r.gaps, r.shaky], [[a], [b], [c]]); assert.equal(r.right, 2);
});
test('belts climb one hall at a time, and black needs the test', () => { assert.deepEqual([0, 1, 6].map((n) => R.beltFor(n, false)), [0, 1, 6]); assert.equal(R.beltFor(6, true), 7); });

test('every hall has enough questions on both paths, and one held back', () => { for (const p of paths) for (const h of halls) { assert.ok(of(p, h, false).length >= 3, `${p} ${h}`); assert.equal(of(p, h, true).length, 1, `${p} ${h}`); } });
test('questions are complete, unique and sourced', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length); assert.equal(new Set(QUESTIONS.map((q) => q.q)).size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    assert.ok(q.q && q.why && q.skill && SOURCES[q.src], q.id);
    if (q.kind === 'pick') { assert.equal(q.options.length, 3, q.id); assert.equal(new Set(q.options.map((o) => o[0])).size, 3); assert.ok(!q.options[0][1] && q.options[1][1] && q.options[2][1], `${q.id}: each wrong option needs a note`); }
    if (q.kind === 'spot') assert.ok(q.lines[q.answer], q.id);
    if (q.kind === 'sort') assert.ok(q.buckets.every((_, n) => q.items.some(([, b]) => b === n)), `${q.id}: a bucket is never used`);
  }
});
test('the longest option is not a giveaway', () => {
  const picks = QUESTIONS.filter((q) => q.kind === 'pick'), longest = picks.filter((q) => q.options[0][0].length > Math.max(q.options[1][0].length, q.options[2][0].length)).length;
  assert.ok(longest / picks.length <= 1 / 3, `the right answer is longest in ${longest} of ${picks.length}`);
});
test('the everyday path stays free of jargon', () => {
  const banned = /\b(tokens?|API|JSON|SKILL\.md|system prompt|tool_result|schema|few-shot|sub-agent|orchestrat\w+|parameter|runtime|repo)\b/i;
  for (const q of QUESTIONS.filter((x) => x.path === 'everyday')) assert.ok(!banned.test(JSON.stringify([q.q, q.why, q.options, q.lines, q.items])), q.id);
});
