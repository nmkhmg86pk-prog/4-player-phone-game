# Who Took the Pie?

A bluffing party game for three or four people. Phones are the controllers and one device is the screen shared to a TV. No app, account or server.

**To play:** open the site on a laptop, press *Use this screen as the TV*, and scan the code with each phone. Everyone needs internet, and the same Wi-Fi works best.

## How it's put together
- `index.html`, `js/tv.js`: the TV, which runs the game
- `play.html`, `js/phone.js`: the phone controller
- `js/match.js`: the rules, with tests in `test/match.test.js`
- `js/net.js`: phones connect straight to the TV page. The free public PeerJS service introduces them.
- `js/art.js`, `js/sound.js`, `js/music.js`, `css/style.css`: drawings, sounds, background music and styling
- `docs/`: the design. `mockups/`: the approved mockups.

There is no build step: any static host works, such as GitHub Pages.

## Tests
- `npm test`: the rules
- `npm install`, then `npm run e2e`: a TV and four phones in real browsers (needs Playwright)

## Third-party files in `vendor/`
PeerJS 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT), Grandstander font (SIL Open Font License).
