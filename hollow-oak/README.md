# Hollow Oak

A jump-and-run puzzle game for one to four players. One screen is the TV, phones are the controllers. No app or account.

**To play:** open this folder's page on the screen, tap **Use as the big screen**, and scan the code with each phone. Everyone needs internet, and the same Wi-Fi works best. With fewer than four players, the Switch button takes turns with the spare characters.

- `engine.js`: the rules (no drawing). `levels.js`: the 20 levels
- `tv.js`, `art.js`: the big screen. `phone.js`: the controller. `net.js`: the connection between them (PeerJS)
- Uses `../vendor/peerjs.min.js`, `../vendor/qrcode.js` and `../vendor/grandstander.woff2`
- `node --test hollow-oak/test/rules.test.js` plays every level from start to finish and checks that each jump has room for error (takes about five minutes)

After changing a file, change the `?v=` value on the scripts in `index.html`, so nobody's browser mixes old and new files.
