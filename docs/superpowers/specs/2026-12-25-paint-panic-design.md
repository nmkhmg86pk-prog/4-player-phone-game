# Paint Panic: design (approved 2026-12-25)

> **Superseded:** replaced by *Who Took the Pie?* (`docs/superpowers/specs/2026-12-25-who-took-the-pie-design.md`). Never built.

**Intent:** a four-player party game with no app or account. One device shows the game (shared to a TV); phones are controllers.

- Join: QR code plus 4-letter code on the TV; type a name, get a color.
- Phone: thumb joystick and a dash button. Moving paints the floor, over other colors too. Dashing into someone stuns them.
- Power-ups: speed, big brush, paint bomb.
- 75-second rounds; most floor wins; first to 3 rounds wins the match; rematch.
- Computer players fill empty slots. A dropped phone is covered by the computer and rejoins with the same color and score.

## Approaches
1. **Phones talk directly to the TV device over WebRTC, static site (picked):** free, no server. Needs a public matchmaking service (PeerJS) and can fail on strict networks.
2. Node WebSocket server: works on more networks, but free hosts sleep and need upkeep.
3. claude.ai page: players would probably need to sign in.

## Builder's calls
- Plain ES modules, no build step; libraries and fonts vendored. Hosted on GitHub Pages.
- The TV runs the whole simulation. Phones send input and are never trusted for state.
- An exact tie is a draw: nobody gets the round.
- A dropped slot is held for its phone; the same name, or anyone after 20 s, may take it over.
