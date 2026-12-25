// Real browsers: one TV and four phones.
//   node test/e2e.cjs match   rounds 1 to 3
//   node test/e2e.cjs end     rounds 4 and 5, the winner, and play again
//   node test/e2e.cjs paint   Paint the Floor, then switching games
//   node test/e2e.cjs race    Animal Race, then switching games
//   node test/e2e.cjs where   Where Is It?
//   node test/e2e.cjs drops   wrong code, full room, refreshes and drop-outs
// Uses a matchmaking server on this computer. To test the live site and the public
// PeerJS service instead: SITE=https://.../4-player-phone-game/ node test/e2e.cjs match
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium, devices } = require('playwright');
const { PeerServer } = require('peer');
const ROOT = path.join(__dirname, '..'), SHOTS = process.env.SHOTS, PART = process.argv[2], DROPS = PART === 'drops', END = PART === 'end', BROKER = { match: 9017, drops: 9018, end: 9019, paint: 9020, race: 9021, where: 9022 }[PART];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const web = http.createServer((q, r) => {
  const f = path.join(ROOT, path.normalize(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); });
});
async function paint({ tv, browser, shot, watch, errors, link, live }) {
  const has = (p, t, ms = 20000) => p.waitForFunction(x => document.body.innerText.includes(x), t, { timeout: ms });
  await tv.click('[data-game=paint]');
  await tv.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('#code')?.textContent));
  const code = await tv.textContent('#code'), phones = [];
  for (const [n, d] of [['Ana', 'iPhone 13'], ['Maximilian', 'iPhone 13 landscape']]) {
    const p = watch(await (await browser.newContext({ ...devices[d], defaultBrowserType: undefined })).newPage(), n);
    await p.goto(link(code)); await p.fill('#name', n); await p.click('.go'); await has(p, 'You’re the'); phones.push(p);
  }
  await shot(tv, 'paint-lobby'); await shot(phones[0], 'pp-lobby');
  await phones[0].click('.go');
  await has(tv, 'Cover the most floor'); await shot(tv, 'paint-count');
  const pct = i => tv.evaluate(k => parseInt(document.querySelector('#val' + k).textContent), i);
  const drag = async (p, dx, dy) => { const b = await p.locator('#pad').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 3 }); };
  await phones[0].waitForSelector('#pad'); await shot(phones[0], 'pp-pad');
  await tv.waitForFunction(() => !document.querySelector('.call'), null, { timeout: 15000 });
  await drag(phones[0], 80, 20); await tv.waitForTimeout(1500); await shot(phones[0], 'pp-drag'); await shot(tv, 'paint-play');
  await phones[0].mouse.move(200, 500); await tv.waitForTimeout(500);
  assert.ok(await pct(0) >= 3, 'Ana painted'); assert.ok(await pct(1) <= 1, 'Maximilian has not moved');
  await phones[0].mouse.up();
  await drag(phones[1], -70, 0); await tv.waitForTimeout(700); await phones[1].mouse.up();
  assert.ok(await pct(1) >= 1, 'landscape phone steers');
  await phones[1].tap('#dash'); await phones[1].waitForSelector('#dash.charging'); await shot(phones[1], 'pp-land');
  console.log('ok joining, steering, dash');
  if (live) { assert.deepEqual(errors, []); console.log('PASS'); process.exit(0); }
  await has(tv, 'the round!'); await shot(tv, 'paint-end'); await shot(phones[0], 'pp-end');
  await tv.reload(); await has(tv, 'Cover the most').catch(() => has(tv, 'Round'));
  await phones[0].waitForSelector('#pad', { timeout: 30000 });
  await phones[1].goto('about:blank');
  await tv.waitForFunction(() => !document.querySelector('.call') && parseInt(document.querySelector('#val1')?.textContent) >= 2, null, { timeout: 25000 });
  console.log('ok TV refresh, computer covers a dropped phone');
  await phones[1].goto(link(code)); if (await phones[1].locator('#name').count()) await phones[1].click('.go');
  await phones[1].waitForSelector('#pad,.pic');
  await tv.evaluate(() => { const m = JSON.parse(sessionStorage['pie-match']); m.s.wins = [2, 2, 2, 2]; sessionStorage['pie-match'] = JSON.stringify(m); location.reload(); });
  await has(tv, 'wins!', 45000); await shot(tv, 'paint-final'); await phones[0].click('text=Play again'); await has(tv, 'Cover the most');
  console.log('ok winner, play again');
  await tv.mouse.move(300, 300); await shot(tv, 'tools'); await tv.mouse.move(310, 300); await tv.click('#menu'); await tv.click('#menu');
  await tv.click('[data-game=pie]'); await has(tv, 'Who Took');
  await has(tv, 'Ana', 30000); await has(tv, 'Maximilian', 30000); await has(phones[0], 'You’re the');
  assert.equal(await tv.textContent('#code'), code);
  console.log('ok switching games keeps the phones');
  assert.deepEqual(errors, []); console.log('PASS'); process.exit(0);
}
async function where({ tv, browser, shot, watch, errors, link, live }) {
  const has = (p, t, ms = 20000) => p.waitForFunction(x => document.body.innerText.includes(x), t, { timeout: ms });
  // A stand-in for Google, so tests need no key and cost nothing.
  const fake = fs.readFileSync(path.join(__dirname, 'fake-google.js'), 'utf8'), google = c => c.route('https://maps.googleapis.com/**', r => r.fulfill({ contentType: 'text/javascript', body: (r.request().url().includes('key=bad') ? 'window.fakeBad=1;' : '') + fake }));
  await google(tv.context());
  await tv.click('[data-game=where]'); await has(tv, 'Connect Google Street View'); await shot(tv, 'w-setup');
  await tv.fill('#gkey', 'bad-key'); await tv.click('#keyform button'); await has(tv, 'did not accept'); await shot(tv, 'w-refused');
  await tv.fill('#gkey', 'good-key'); await tv.click('#keyform button');
  await tv.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('#code')?.textContent));
  const code = await tv.textContent('#code'), phones = [];
  for (const [n, d] of [['Ana', 'iPhone 13'], ['Maximilian', 'iPhone 13 landscape']]) {
    const c = await browser.newContext({ ...devices[d], defaultBrowserType: undefined }); await google(c);
    const p = watch(await c.newPage(), n);
    await p.goto(link(code)); await p.fill('#name', n); await p.click('.go'); await has(p, 'You’re the'); phones.push(p);
  }
  const [a, b] = phones, cam = () => tv.evaluate(() => ({ ...fakePano.pov, pano: fakePano.pano }));
  await shot(tv, 'w-lobby'); await a.click('.go');
  await has(tv, 'Place 1 of 8: where'); await a.waitForSelector('#mapbox .gmap'); await shot(tv, 'w-look');
  assert.ok(await tv.evaluate(() => { const r = document.querySelector('#clock').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).id === 'clock'; }), 'the clock is not covered'); await shot(a, 'wp-map');
  assert.ok(await a.locator('#lock').isDisabled(), 'no lock before a pin');
  const c1 = await cam(); await a.click('[aria-label="Turn right"]'); await tv.waitForTimeout(1500); const c2 = await cam();
  assert.ok(Math.abs(((c2.heading - c1.heading) % 360 + 360) % 360 - 45) < 2, `turned right ${c1.heading} to ${c2.heading}`);
  await a.click('[aria-label="Turn left"]'); await tv.waitForTimeout(1500); await a.click('#walk'); await tv.waitForTimeout(500);
  assert.notEqual((await cam()).pano, c1.pano, 'walked');
  assert.equal(await tv.evaluate(() => JSON.parse(localStorage['pie-views']).n), 2, 'counts what Google may count');
  await a.click('#mapbox'); await has(a, 'Tap again to move it');
  await a.click('#lock'); await has(a, 'Locked in!'); await has(tv, 'Ana ✓');
  await b.click('#mapbox'); await has(b, 'Tap again'); await shot(b, 'wp-land'); await b.click('#lock');
  await tv.waitForSelector('.spotname'); await shot(tv, 'w-reveal'); await has(b, ' km, +'); assert.equal(await tv.evaluate(() => JSON.parse(localStorage['pie-views']).n), 2, 'the answer costs no extra view'); await shot(a, 'wp-reveal');
  console.log('ok key, joining, turn, walk, pin, lock, answer');
  if (live) { assert.deepEqual(errors, []); console.log('PASS'); process.exit(0); }
  await a.waitForTimeout(4200); await a.click('.go'); await has(tv, 'Place 2 of 8: where');
  await has(a, 'Tap where you think'); await a.click('#mapbox'); await has(a, 'Tap again'); await a.waitForTimeout(1500);
  const spot = (await cam()).pano;
  await a.reload(); if (await a.locator('#name').count()) await a.click('.go');
  await tv.reload(); await has(tv, 'Place 2 of 8: where'); assert.equal((await cam()).pano, spot);
  await a.waitForSelector('#mapbox .gmap', { timeout: 30000 }); await has(a, 'Tap again to move it');
  console.log('ok TV and phone refresh keep the place and the pin');
  await tv.evaluate(() => { const m = JSON.parse(sessionStorage['pie-match']); m.s.round = 8; m.s.left = 3; sessionStorage['pie-match'] = JSON.stringify(m); location.reload(); });
  await tv.waitForSelector('.spotname', { timeout: 40000 }); await a.waitForTimeout(4500); await a.click('.go');
  await has(tv, 'wins!'); await shot(tv, 'w-final');
  await tv.evaluate(() => { const v = JSON.parse(localStorage['pie-views']); v.n = 3950; localStorage['pie-views'] = JSON.stringify(v); });
  await a.waitForFunction(() => !document.querySelector('.go')); console.log('ok winner, and no new game near the free limit');
  await tv.evaluate(() => localStorage.removeItem('pie-views')); await a.click('text=Play again'); await has(tv, 'Place 1 of 8: where');
  await tv.mouse.move(300, 300); await tv.mouse.move(310, 300); await tv.click('#menu'); await tv.click('#menu');
  await tv.click('[data-game=paint]'); await a.waitForSelector('.pic'); await has(tv, 'Ana', 30000);
  assert.deepEqual(errors, []); console.log('PASS'); process.exit(0);
}
async function race({ tv, browser, shot, watch, errors, link, live }) {
  const has = (p, t, ms = 20000) => p.waitForFunction(x => document.body.innerText.includes(x), t, { timeout: ms });
  await tv.click('[data-game=race]');
  await tv.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('#code')?.textContent));
  const code = await tv.textContent('#code'), phones = [];
  for (const [n, d] of [['Ana', 'iPhone 13'], ['Maximilian', 'iPhone 13 landscape']]) {
    const p = watch(await (await browser.newContext({ ...devices[d], defaultBrowserType: undefined })).newPage(), n);
    await p.goto(link(code)); await p.fill('#name', n); await p.click('.go'); await has(p, 'You’re the'); phones.push(p);
  }
  await shot(tv, 'race-lobby'); await phones[0].click('.go');
  await has(tv, 'Run to the finish'); await shot(tv, 'race-count');
  await phones[0].waitForSelector('#run'); await shot(phones[0], 'pr-pad'); await shot(phones[1], 'pr-land');
  // Ana taps and jumps now and then; Maximilian does nothing and only jogs.
  const go = () => tv.waitForFunction(() => !document.querySelector('.call'), null, { timeout: 25000 });
  const drive = async (p, until) => { for (let i = 0; !(await until()); i++) { await (await p.$(i % 9 === 8 ? '#jump' : '#run'))?.tap({ timeout: 500 }).catch(() => {}); await p.waitForTimeout(110); if (i > 250) throw Error('race never ended'); } };
  await go();
  let n = 0; await drive(phones[0], () => ++n > 22);
  await shot(tv, 'race-play');
  const place = i => tv.textContent('#val' + i);
  assert.ok(await place(0) < await place(1), `Ana ${await place(0)}, Maximilian ${await place(1)}`);
  console.log('ok joining, running, jumping');
  if (live) { assert.deepEqual(errors, []); console.log('PASS'); process.exit(0); }
  await drive(phones[0], () => phones[0].evaluate(() => document.body.innerText.includes('You finished')));
  await shot(phones[0], 'pr-done');
  await has(tv, 'wins the race!'); await shot(tv, 'race-end');
  await tv.waitForTimeout(1200);
  await tv.evaluate(() => { const m = JSON.parse(sessionStorage['pie-match']); m.s.wins = [2, 2, 2, 2]; sessionStorage['pie-match'] = JSON.stringify(m); location.reload(); });
  await go(); await phones[0].waitForSelector('#run', { timeout: 20000 });
  await has(tv, 'wins!', 45000); await phones[0].click('text=Play again'); await has(tv, 'Run to the finish');
  console.log('ok finish, TV refresh, winner, play again');
  await tv.click('#menu', { force: true }); await tv.click('#menu', { force: true });
  await tv.click('[data-game=paint]'); await has(tv, 'the Floor'); await has(tv, 'Maximilian', 30000); await has(tv, 'Ana', 30000);
  await phones[0].click('.go'); await phones[0].waitForSelector('#pad');
  console.log('ok switching games keeps the phones');
  assert.deepEqual(errors, []); console.log('PASS'); process.exit(0);
}
(async () => {
  const SITE = process.env.SITE;
  if (!SITE) PeerServer({ port: BROKER, host: '127.0.0.1', path: '/' });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const base = SITE || `http://127.0.0.1:${web.address().port}/`;
  const browser = await chromium.launch({ ...(SITE && process.env.HTTPS_PROXY && { proxy: { server: process.env.HTTPS_PROXY } }), args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const q = SITE ? '' : `&broker=${BROKER}`;
  const errors = [], watch = (p, n) => { p.on('pageerror', e => errors.push(`${n}: ${e.message}`)); p.on('response', r => r.status() >= 400 && errors.push(`${n}: ${r.status()} ${r.url()}`)); return p; };
  const tv = watch(await browser.newPage({ viewport: { width: 1280, height: 720 } }), 'tv');
  const shot = async (p, n) => { if (SHOTS) { await p.waitForTimeout(700); await p.screenshot({ path: `${SHOTS}/${n}.png` }); } };
  await tv.goto(`${base}?${q}${['paint', 'race'].includes(PART) ? '&secs=8' : ''}`);
  await shot(tv, 'front');
  if (['paint', 'race', 'where'].includes(PART)) return { paint, race, where }[PART]({ tv, browser, shot, watch, errors, link: c => `${base}play.html?r=${c}${q}`, live: !!SITE });
  await tv.click('[data-game=pie]');
  await tv.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('#code')?.textContent));
  const code = await tv.textContent('#code');
  const link = `${base}play.html?r=${code}${q}`;

  const join = async (name, device = 'iPhone 13') => {
    const ctx = await browser.newContext({ ...devices[device], defaultBrowserType: undefined });
    const p = watch(await ctx.newPage(), name);
    await p.goto(link); await p.fill('#name', name);
    if (name === 'Ana') await shot(p, 'p-form');
    await p.click('.go'); return p;
  };
  const has = (p, t, ms = 20000) => p.waitForFunction(x => document.body.innerText.includes(x), t, { timeout: ms });
  const phones = [];
  for (const [n, d] of [['Ana', 'iPhone 13'], ['Maximilian', 'iPhone SE'], ['<b>Cy', 'Pixel 7'], ['Dee', 'iPhone 13 landscape']]) { phones.push(await join(n, d)); await has(phones.at(-1), 'You’re the'); }
  assert.equal(await tv.locator('.tag b').count(), 0, 'names are shown as text');
  await shot(tv, 'lobby'); await shot(phones[0], 'p-lobby');

  if (DROPS) {
  const fifth = await join('Eve'); await has(fifth, 'already has four'); await fifth.context().close();
  const lost = watch(await browser.newPage(), 'lost');
  await lost.goto(`${base}play.html?r=ZZZZ${q}`); await lost.fill('#name', 'Zed'); await lost.click('.go');
  await has(lost, 'No game found', 30000); await lost.close();
  console.log('ok full room, wrong code');
  }

  await phones[0].click('.go');
  const tap = (p, a) => p.click(`[data-act*='${a}']`);
  if (END) { // jump to round 4 by editing the saved match, then refreshing the TV
    await has(tv, 'Someone took the pie!'); await tv.waitForTimeout(1300);
    await tv.evaluate(() => { const m = JSON.parse(sessionStorage['pie-match']); Object.assign(m.s, { round: 4, left: 4 }); sessionStorage['pie-match'] = JSON.stringify(m); location.reload(); });
  }
  for (let round = END ? 4 : 1; round <= { match: 3, drops: 2, end: 5 }[PART]; round++) {
    await has(tv, round === 1 ? 'Someone took the pie!' : round === 5 ? 'double points' : `Round ${round} of 5`);
    if (round === 1) { await shot(tv, 'intro'); await shot(phones[0], 'p-intro'); await tv.waitForTimeout(1200); await phones[1].click('text=Skip the rules'); }
    await Promise.all(phones.map(p => p.waitForSelector('.three')));
    const roles = await Promise.all(phones.map(p => p.textContent('h3')));
    const thief = roles.findIndex(r => r.includes('thief'));
    assert.equal(roles.filter(r => r.includes('thief')).length, 1);
    if (round === 1) {
      await shot(tv, 'secret'); for (let i = 0; i < 4; i++) await shot(phones[i], `p-secret${i}`);
    }
    if (DROPS && round === 1) {
      await phones[2].reload(); await phones[2].waitForSelector('.three');
      console.log('ok phone refresh keeps its seat');
      await phones[1].context().setOffline(true); // signalling only; close the page to cut the link
      const ctx = phones[1].context(); await phones[1].goto('about:blank');
      await has(tv, 'Waiting for Maximilian'); await shot(tv, 'waiting'); await shot(phones[0], 'p-waiting');
      await ctx.setOffline(false); await phones[1].goto(link); // a fresh scan
      if (await phones[1].locator('#name').count()) await phones[1].click('.go');
      await phones[1].waitForSelector('.three');
      assert.equal(await phones[1].textContent('h3'), roles[1]);
      console.log('ok drop-out pauses, then resumes with the same role');
    }
    for (let i = 0; i < 4; i++) { await tap(phones[i], '"v":"pond"'); await phones[i].locator('.three').nth(1).locator('button').nth(1).click(); }
    await has(tv, 'Here come the clues');
    if (DROPS && round === 2) {
      await tv.reload(); await Promise.all(phones.map(p => p.waitForSelector('.two', { timeout: 40000 })));
      assert.equal(await tv.evaluate(() => JSON.parse(sessionStorage['pie-code'])), code);
      console.log('ok TV refresh keeps the game');
    }
    await has(tv, 'One clue is fake!');
    if (round === 1) { await shot(tv, 'talk'); for (let i = 0; i < 4; i++) await shot(phones[i], `p-talk${i}`); }
    for (const p of phones) await tap(p, 'ready');
    await has(tv, 'Who took the pie?');
    if (round === 1) { await shot(phones[0], 'p-vote'); await shot(phones[3], 'p-vote3'); }
    const name = ['Ana', 'Maximilian', '<b>Cy', 'Dee'][thief];
    for (let i = 0; i < 4; i++) await phones[i].locator('.face', { hasText: round === 2 && i !== thief ? ['Ana', 'Maximilian', '<b>Cy', 'Dee'].find((_, j) => j !== i && j !== thief) : name }).or(phones[i].locator('.face')).first().click();
    if (round === 1) await shot(tv, 'vote');
    await has(tv, 'The thief was...');
    assert.ok(!(await phones[0].innerText('body')).includes('Fooled'));
    await has(tv, `It was ${name}!`);
    if (round < 3) { await tv.waitForTimeout(900); await shot(tv, `reveal${round}`); await shot(phones[thief], `p-reveal${round}`); }
    await phones[0].locator('.go:not([disabled])').click();
  }
  if (END) {
  await has(tv, 'pie!'); await shot(tv, 'final'); await shot(phones[0], 'p-final');
  await phones[0].click(process.env.OLD ? '.go' : 'text=Play again'); await has(tv, 'Someone took the pie!');
  console.log('ok last rounds, winner, play again');
  }
  for (const [i, p] of phones.entries()) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `phone ${i} scrolls sideways`);
  assert.deepEqual(errors, []);
  console.log('PASS'); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
