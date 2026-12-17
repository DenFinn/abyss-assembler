# Abyss Assembler — Unreleased development

> This branch contains unreleased development updates that have not been uploaded to itch.io and are not part of the Game Off 2026 voting build. The released game on itch.io, including its previously announced post-deadline patch, remains unchanged.

A real-time dungeon defense and golem assembly game created for GitHub Game Off 2026.

## Play

[Play the released game on itch.io](https://denfinn.itch.io/abyss-assembler).

## Run locally

From this directory, with Python 3 installed:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a modern desktop browser. No build step, package installation, API key, or backend service is required. Progress is stored locally in the browser.

## Source layout

- `index.html`: game entry point and interface.
- `main.js`: application loop and input handling.
- `sim.js`: gameplay simulation.
- `dungeon_map.js`: dungeon map and pathfinding.
- `save.js`: local save handling.
- `sprites.js`, `character-runtime*.js`, and `assets/`: game visuals and animation.
- `localization*.js`: Chinese and English text.
- `audio.js`, `audio-mixer.js`: synthesized effects and recorded-audio playback code.

This branch contains the readable HTML, JavaScript, CSS, and permitted visual/font assets from the December 17, 2026 development checkpoint (a18032a). Development prototypes, internal documents, test saves, and private development history are excluded.

## Audio and asset distribution

Recorded music and sound effects (`assets/audio/`) are omitted because their source packs have mixed redistribution terms, including restrictions on standalone redistribution. The full playable release with audio is available on itch.io.

In this public copy, `AUDIO_ASSETS_INCLUDED` in `audio-mixer.js` is `false`, so the game does not request the omitted files. Existing synthesized sound effects remain available; recorded music and effects are unavailable. The original release files are unchanged.

No open-source license is granted by this repository. Public access to the source does not by itself grant permission to reuse or redistribute the code or artwork. Third-party assets remain subject to their respective terms. Fredoka and Fraunces are distributed under their respective SIL Open Font License texts in `assets/fonts/`.

## AI disclosure

AI was extensively used in development, including programming, artwork, animation, writing, game design, and testing.
