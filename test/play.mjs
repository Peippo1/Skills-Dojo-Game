// A bot plays both paths in a real browser, on a phone-sized screen, and takes screenshots.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { QUESTIONS } from '../site/questions.js';

const root = new URL('../site/', import.meta.url).pathname, shots = new URL('../shots/', import.meta.url).pathname, types = { '.html': 'text/html', '.js': 'text/javascript' };
await mkdir(shots, { recursive: true });
const server = createServer(async (q, r) => { try { const f = q.url === '/' ? 'index.html' : q.url.slice(1); r.setHeader('content-type', types[extname(f)] || 'text/plain'); r.end(await readFile(join(root, f))); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] }), errors = [];
async function open(o) { const p = await browser.newPage(o); p.on('pageerror', (e) => errors.push(e.message)); await p.route(/googleapis|gstatic/, (r) => r.abort()); await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForTimeout(400); return p; }
const page = await open({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), seen = new Set();
const shot = async (n, p = page, full = false) => { if (!seen.has(n)) { seen.add(n); await p.waitForTimeout(200); await p.screenshot({ path: join(shots, `${n}.png`), fullPage: full }); } };
const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.dojo.state)));
const tap = (text, exact = false) => page.locator('#panel button', { hasText: exact ? new RegExp(`^${text}`) : text }).first().click({ timeout: 4000 });
const sideways = async (where) => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errors.push(`${where} is ${over}px too wide`); };

/** Answers the question on screen, right or wrong. */
async function answer(right, sure) {
  const q = QUESTIONS.find((x) => x.id === currentId);
  const btn = page.locator('#panel .opts button');
  if (q.kind === 'pick') await btn.filter({ hasText: q.options[right ? 0 : 1][0] }).first().click();
  if (q.kind === 'spot') await btn.nth(right ? q.answer : (q.answer + 1) % q.lines.length).click();
  if (q.kind === 'order') for (const s of right ? q.steps : [...q.steps].reverse()) await btn.filter({ hasText: s }).click();
  if (q.kind === 'sort') for (const [t, b] of q.items) await page.locator('.item', { hasText: t }).locator('button').nth(right ? b : (b + 1) % q.buckets.length).click();
  await shot(`20-${q.path}-${q.kind}`, page, true); await sideways(q.id); await tap(sure ? 'I’m sure' : 'Not sure');
}
let currentId = null; const results = {};
await shot('01-cover');
for (const path of ['everyday', 'builder']) {
  await tap(path === 'everyday' ? 'Everyday path' : 'Builder path'); await shot(`10-map-${path}`); await sideways('map'); let n = 0, losses = 0;
  for (let hall = 0; hall < 6; hall++) {
    if (hall === 1) { await tap('Face'); await shot('15-intro'); await tap('Bow and begin'); } else { await tap('Face'); await tap('Bow and begin'); }
    for (let guard = 0; guard < 40; guard++) {
      let s = await state(); currentId = s.id; await shot(`19-hall-${path}-${hall}`);
      const wrong = path === 'builder' && hall === 2 && losses === 0 ? true : n % 5 === 1; n++; await answer(!wrong, n % 3 !== 0); await shot(wrong ? '30-wrong' : '31-right', page, true); await sideways('answer');
      s = await state(); const over = s.bout.queue.length === 0, out = s.bout.hearts <= 0; await tap(over || out ? 'Finish' : 'Next');
      if (out && !over) { losses++; await shot('32-out-of-hearts'); await tap('Get back up'); } if (over) break;
    }
    await shot(`40-belt-${hall}`, page, true); await tap('Back to the map');
  }
  await shot(`50-map-done-${path}`); await tap('Face the Black Box'); await shot(`54-black-box`); await tap('Bow and begin');
  for (let i = 0; i < 10; i++) { currentId = (await state()).id; await answer(i !== 4, i !== 7); await shot('55-exam-answer'); await tap(i === 9 ? 'Finish' : 'Next'); }
  await shot(`60-exam-${path}`); await tap('My results'); await shot(`70-results-${path}`, page, true); await sideways('results');
  const s = await state(); results[path] = { cleared: s.save[path].cleared.length, black: s.save[path].black, exam: s.save[path].bestExam, answered: Object.keys(s.save[path].log).length, losses }; await tap('Back to the map'); await tap('Change path');
}
await page.reload(); await page.waitForTimeout(300); const kept = (await state()).save.everyday.black;
const wide = await open({ viewport: { width: 1280, height: 800 } }); await shot('90-desktop-cover', wide); await wide.keyboard.press('Enter'); await wide.waitForTimeout(200); await shot('91-desktop-map', wide); await wide.keyboard.press('Enter'); await wide.keyboard.press('Enter'); await wide.waitForTimeout(200); await wide.keyboard.press('2'); await shot('92-desktop-bout', wide);
await browser.close(); server.close();
const ok = !errors.length && kept && Object.values(results).every((r) => r.cleared === 6 && r.black) && results.everyday.answered === 24 && results.builder.answered === 30;
console.log(JSON.stringify({ results, kept, errors: [...new Set(errors)] }, null, 1)); console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
