# Paint Panic plan

> **Superseded:** replaced by *Who Took the Pie?* (`docs/superpowers/specs/2026-12-25-who-took-the-pie-design.md`). Never built.

**Spec:** ../specs/2026-12-25-paint-panic-design.md

1. `js/game.js`: pure rules and bots. `createGame(rng)`; tests in `test/game.test.js`.
2. `js/roster.js`: who holds which slot. `createRoster(slots)`; tests in `test/roster.test.js`.
3. `js/net.js`: PeerJS wrappers for host and phone, with reconnects.
4. `index.html`, `js/tv.js`, `js/draw.js`, `js/sound.js`: TV.
5. `play.html`, `js/phone.js`: controller.
6. `test/e2e.cjs`: local broker, one TV and phones in Chromium.

**Review focus:** phone reload keeps slot; fifth phone refused; malformed messages ignored; TV reload keeps the code; locked phone is covered by a bot, then resumes.
