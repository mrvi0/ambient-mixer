# Stillroom

Browser ambient mixer — layer rain, fire, wind, ocean and more. Mix runs entirely in the browser via the Web Audio API.

Ambient loops are **CC0** from [SpritePilot](https://spritepilot.com/free-game-assets/sound-effects/ambient).

## Run

```bash
npm install
npm run dev
```

## Notes

- Click **Listen** first (browsers block audio until a user gesture). Samples load on first play.
- Each layer plays two staggered copies of the loop to soften seams.
- Mix levels persist in `localStorage`.
