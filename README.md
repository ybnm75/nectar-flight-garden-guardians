# Nectar Flight: Garden Guardians

[![Play online](https://img.shields.io/badge/PLAY_ONLINE-ffd84f?style=for-the-badge&logoColor=111)](https://ybnm75.github.io/nectar-flight-garden-guardians/)
[![Deploy to GitHub Pages](https://github.com/ybnm75/nectar-flight-garden-guardians/actions/workflows/pages.yml/badge.svg)](https://github.com/ybnm75/nectar-flight-garden-guardians/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![Nectar Flight gameplay](web/media/gameplay-preview.png)

**[Play the complete campaign in your browser](https://ybnm75.github.io/nectar-flight-garden-guardians/)**

Nectar Flight is an original third-person bee-flight adventure about Pip, a young hive courier who
must save the final Golden Bloom before Captain Vesper's hornets and an approaching storm cut the
garden off for good. It combines arcade flight, exploration, projectile combat, a boss encounter,
weather, and cinematic storytelling in a procedural 3D world.

## Campaign

1. **Flight School** — master eight precision rings and learn Pip's flight model.
2. **The Pollen Promise** — explore the garden, build pollen combos, and find restorative dew.
3. **Hornets at the Gate** — evade incoming stings, defeat four raiders, and face Captain Vesper.
4. **The Storm Run** — race through rain and lightning to deliver the Golden Bloom in time.

The story includes a cinematic prologue and epilogue, mission briefings, reactive radio dialogue,
health and stamina management, boost trails, chain scoring, hidden pickups, a multi-hit boss, a
persistent best score, and a final Guardian rank.

## Controls

| Action | Control |
| --- | --- |
| Fly | `WASD` |
| Look | Mouse or arrow keys |
| Rise / descend | `Space` / `Ctrl` |
| Boost | `Shift` |
| Sonic pulse | `E` during combat |
| Pause | `P` |

Click the game after a mission briefing to capture the mouse. Press `Esc` to release it.

## Run locally

No installation or internet connection is required after cloning:

```text
git clone https://github.com/ybnm75/nectar-flight-garden-guardians.git
cd nectar-flight-garden-guardians
```

On Windows, double-click `Play Nectar Flight.bat`. On any platform, open `web/index.html` in a
modern browser.

## Technology

- **Blood 0.0.30** for the native gameplay implementation and tested game logic
- **Three.js** for the reliable browser edition
- Procedural geometry, animation, terrain, water, weather, lighting, UI, and synthesized audio
- GitHub Actions and GitHub Pages for continuous public deployment

The `game/` directory contains the Blood implementation and Raylib C bridge. It passes
`blood check`, all three pure-logic tests under the Blood VM, and `blood lint` with zero findings. The web
edition is the recommended portable release because some antivirus products quarantine newly built
unsigned native executables.

## Original project and attribution

This is an independent original game inspired by the feeling of classic bee-themed adventure games.
It does not use movie characters, names, dialogue, audio, maps, or extracted assets and is not
affiliated with or endorsed by DreamWorks Animation. Three.js is included under its MIT license in
`web/vendor/THREE-LICENSE.txt`.

## License

Original project code is released under the [MIT License](LICENSE).
