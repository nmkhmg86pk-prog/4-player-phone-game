# Who Took the Pie?: design

**Status: approved 2026-12-25.** Mockups approved the same day; game built.

**Added while building:** a short rules screen before round 1 (skippable); 40 s for the first secret step; clues appear one at a time; "More time" adds 30 s, twice a round at most; a "Ready to vote" button; the game only pauses for a missing phone when it needs that player's choice, so phones may sleep while people talk; refreshing the TV page keeps the match.

**Intent:** a bluffing party game for three or four people of mixed ages. One device shows the game (shared to a TV); phones are controllers. No app or account. A match lasts about 15 minutes.

**Chosen by the owner:** mixed ages, bluffing, soft cartoon look, about 15 minutes, this game idea, three or four real players with no computer players.

## Story
Animal friends live in a woodland village. Each round someone has stolen the pie. One player is secretly the thief; the others are helpers.

## One round (about 3 minutes)
1. **Secret, 25 s.** Phones show roles. Helpers choose where they were: garden, pond or library. The thief was in the kitchen, so picks a place to pretend they were, and one clue to fake. Everyone gets the same number of taps, so nobody gives themselves away.
2. **Clues, 20 s.** The TV shows where everyone says they were and three picture clues. Exactly one clue is fake. Each helper's phone shows who was really with them.
3. **Talk, 75 s.** Players argue aloud.
4. **Vote, 15 s.** Secret vote on phones. The thief votes too, but it does not count.
5. **Reveal, 20 s.** Thief, fake clue and points.

## Clues
Each animal has or lacks a hat, boots and a scarf. Outfits change every round. With four players the outfits are arranged so any two traits identify one animal, for example:

| hat | boots | scarf |
|---|---|---|
| yes | yes | yes |
| yes | no | no |
| no | yes | no |
| no | no | yes |

Flipping one of the thief's three traits then leaves three suspects and clears exactly one helper. With three players, use three of the four outfits; a fake clue clears one helper or nobody.

## Scoring
- A helper who votes for the thief: 2 points.
- The thief escapes: 3 points. Caught if at least two helpers name them (with three players, that means both).
- Five rounds; the last counts double.
- The thief is random each round, leaning toward players who have not had a turn, but never certain.

## Other rules
- Pictures and very short words; no typing after the name; a "need more time" button.
- If a phone drops out, the game pauses so it can rejoin. If it does not return, the round restarts without that player, as long as three remain.
- Look: soft pastels, rounded storybook animals, large dark lettering readable from the couch.

## Approaches
1. **Phones connect directly to the TV device over WebRTC, static site (proposed):** free, no server. Uses the public PeerJS service for connecting, and can fail on strict networks.
2. Node WebSocket server: works on more networks, but free hosts sleep and need upkeep.
3. claude.ai page: players would probably need to sign in.

Hosting: GitHub Pages. On the free GitHub plan this needs a public repository.
