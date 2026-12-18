# Emberfall Duel

An original, offline card battler for the make.fun “Make the best card game” bounty.
Summon elemental champions, chain their **resonance**, and break the Hollow King
before the last star falls.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — the game is static
files with no build step and makes no network requests.

- **Mouse:** click a card in hand, then a glowing slot or target. Click a ready
  (green-glowing) champion, then an enemy champion or the King to attack.
- **Keyboard:** `1`–`8` select a card, `Enter` plays it, `A` cycles ready
  champions, `E` ends the turn, `M` toggles sound, `Esc` deselects.
- Three difficulty levels (Story / Duel / Legend), 22 original cards,
  keywords (Rush, Guard, Shield, Venom, Drain, Freeze), a resonance combo
  system, synthesized sound, and win/defeat screens with duel statistics.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html`, `game/styles.css`, `game/game.js` — the whole game
- `screenshots/` — title, battle, climax and victory captures
- `shots.json` — the deterministic states the screenshots were taken from
- `main.ts`, `serve.ts` — hand-in entrypoint and local server

MIT licensed. All names, art direction, cards and code are original.
