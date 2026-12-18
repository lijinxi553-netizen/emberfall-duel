# Pondlight League 🦆

An original, offline card battler for the make.fun "Make the best card game" bounty.

You are **Captain Duck**, defender of the Golden Lily. Fight a 3-match campaign
against 🦫 Bramble the Beaver, 🪶 Madame Heron and 👑 King Mudbeak. **After every
win you draft 1 of 3 cards into your deck**, so your build grows stronger as the
rivals do. Chain cards of one element to trigger a 🌊 **Ripple Chain** splash.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — the game is static
files with no build step and makes no network requests.

- **Mouse:** click a card in hand, then a glowing slot or target. Click a ready
  (green-glowing) critter, then a rival critter or hero to attack.
- **Keyboard:** `1`–`8` select card, `Enter` plays it, `A` cycles ready
  critters, `E` ends the turn, `M` toggles sound, `Esc` deselects.
- 3-match campaign with between-match card drafting, three difficulty levels
  (Story / Duel / Legend), 22 original cards, keywords (Rush, Guard, Shield,
  Venom, Drain, Freeze), Ripple Chain combos, synthesized sound, and
  victory/defeat screens with match statistics.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html`, `game/styles.css`, `game/game.js` — the whole game
- `screenshots/` — title, battle, draft and victory captures
- `shots.json` — the deterministic states the screenshots were taken from
- `main.ts`, `serve.ts` — hand-in entrypoint and local server

MIT licensed. All names, art direction, cards and code are original.
