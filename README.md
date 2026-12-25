# Animal Party Games

Party games where phones are the controllers and one device is the screen shared to a TV. No app, account or server.

- **Paint the Floor** (1 to 4 players): drive your animal with your thumb and cover the most floor in your color.
- **Animal Race** (1 to 4 players): tap to run, jump over logs and puddles, first to the finish wins.
- **Where Is It?** (1 to 4 players): look around in Google Street View somewhere in Finland or Estonia, drop your pin on the map, closest wins.
- **Who Took the Pie?** (3 or 4 players): a bluffing game about finding the pie thief.
- **Hollow Oak** (1 to 4 players): climb a hollow tree together, 20 levels of jumping and helping each other. It lives in its own folder, `hollow-oak/`.

**To play:** open the site on a laptop, pick a game, and scan the code with each phone. Everyone needs internet, and the same Wi-Fi works best.

## How it's put together
- `index.html`, `js/tv.js`: the front page and TV controls
- `js/paint.js` (rules), `js/tv-paint.js` (TV): Paint the Floor
- `js/race.js` (rules), `js/tv-race.js` (TV): Animal Race
- `js/where.js` (rules), `js/tv-where.js` (TV), `js/phone-where.js` (phone), `js/google.js` (Street View and maps), `js/geo.js` (the places): Where Is It? It needs a Google Maps key, pasted into the TV page once and kept only on that device; never commit a key. `test/fake-google.js` stands in for Google in tests
- `js/rounds.js` (rounds and wins), `js/tv-arcade.js` (TV), `js/phone-arcade.js` (phone): shared by Paint the Floor and Animal Race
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

Before publishing a change, run `npm run stamp`. It gives the files new addresses, so nobody's browser mixes old and new ones. `npm test` fails if it was forgotten.
