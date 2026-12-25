# Animal Party Games

Party games where phones are the controllers and one device is the screen shared to a TV. No app, account or server.

- **Paint the Floor** (1 to 4 players): drive your animal with your thumb and cover the most floor in your color.
- **Animal Race** (1 to 4 players): tap to run, jump over logs and puddles, first to the finish wins.
- **Who Took the Pie?** (3 or 4 players): a bluffing game about finding the pie thief.

**To play:** open the site on a laptop, pick a game, and scan the code with each phone. Everyone needs internet, and the same Wi-Fi works best.

## How it's put together
- `index.html`, `js/tv.js`: the front page and TV controls
- `js/paint.js` (rules), `js/tv-paint.js` (TV): Paint the Floor
- `js/race.js` (rules), `js/tv-race.js` (TV): Animal Race
- `js/rounds.js` (rounds and wins), `js/tv-arcade.js` (TV), `js/phone-arcade.js` (phone): shared by those two
- `js/match.js` (rules), `js/tv-pie.js` (TV): Who Took the Pie?
- `play.html`, `js/phone.js`: the phone, for every game
- `js/seats.js`, `js/host.js`, `js/net.js`: seats, the room, and connections. Phones connect straight to the TV page; the free public PeerJS service introduces them.
- `js/tv-ui.js`, `js/art.js`, `js/sound.js`, `js/music.js`, `css/style.css`: shared screens, drawings, sound and styling
- `docs/`: designs. `mockups/`: the pie game's approved mockups.

There is no build step: any static host works, such as GitHub Pages.

## Tests
- `npm test`: the rules and drawings
- `npm install`, then `npm run e2e`: a TV and phones in real browsers (needs Playwright)

## Third-party files in `vendor/`
PeerJS 1.5.5 (MIT), qrcode-generator 2.0.4 (MIT), Grandstander font (SIL Open Font License).
