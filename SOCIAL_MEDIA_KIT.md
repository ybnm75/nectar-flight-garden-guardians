# Nectar Flight launch kit

## LinkedIn post

**One prompt started it. Shipping it took engineering.**

I asked an AI coding agent to help me turn the feeling of a childhood bee adventure into an original
game—without copying movie characters, dialogue, maps, audio, or extracted assets.

That first prompt became **Nectar Flight: Garden Guardians**, a cinematic third-person flight game
with four story chapters, exploration, pollen combos, projectile combat, a multi-hit boss, dynamic
weather, and a final delivery through a lightning storm.

The technology experiment was just as important as the game. I used **Blood 0.0.30**, a new
general-purpose language from Anomaly, for the native implementation and tested gameplay logic.

What made Blood interesting to me:

- It compiles to native code and WebAssembly.
- Incremental `blood check` and selective tests create a very fast feedback loop.
- Ownership is checked at compile time without a garbage collector or lifetime parameters.
- Explicit services through `needs` and `provide` are designed to make dependencies replaceable in tests.
- C interoperability let me connect the native game to Raylib through a small bridge.
- The CLI puts checking, testing, linting, benchmarking, and profiling in one workflow.

For portability, I also created a Three.js browser edition and published it through GitHub Pages.
The Blood package currently passes its compiler check, all 3 gameplay-logic tests, and lint with 0
findings.

Blood is still early pre-alpha, has known ownership-checker gaps, and its Windows support is
experimental. I would not present it as production-ready yet—but that is exactly why building a real
prototype with it was so interesting.

The biggest lesson: AI can remove the fear of the blank page. Product direction, iteration, testing,
technical tradeoffs, and publishing are what turn that first prompt into something people can play.

🎮 Play: https://ybnm75.github.io/nectar-flight-garden-guardians/

💻 Source: https://github.com/ybnm75/nectar-flight-garden-guardians

What would you build to test a brand-new programming language?

#GameDevelopment #ProgrammingLanguages #BloodLang #IndieGame #ThreeJS #WebGL #OpenSource #AI

Teaser video: [download the 14-second live-gameplay LinkedIn MP4](https://github.com/ybnm75/nectar-flight-garden-guardians/releases/download/v1.0.0/nectar-flight-linkedin-teaser.mp4).

Upload the MP4 directly to LinkedIn so it autoplays in the feed, then paste the post copy above.

## Instagram Reel

Video: [download the 14-second vertical Reel](https://github.com/ybnm75/nectar-flight-garden-guardians/releases/download/v1.0.0/nectar-flight-instagram-reel.mp4).

Post caption:

One prompt started this. Then it became a playable world. 🐝

I built **Nectar Flight: Garden Guardians**—an original browser game with high-speed flight,
pollen runs, sonic combat, a boss battle, and a race through a lightning storm.

The native gameplay systems were prototyped with **Blood 0.0.30**, a new pre-alpha programming
language, while Three.js powers the edition anyone can play in a browser.

Play free through the link in my bio. Would you take on Captain Vesper?

#IndieGame #GameDev #BloodLang #ThreeJS #WebGame #BuildInPublic #OpenSource

## Instagram Story teaser

Video: [download the 8-second vertical Story](https://github.com/ybnm75/nectar-flight-garden-guardians/releases/download/v1.0.0/nectar-flight-instagram-story.mp4).

Upload the Story, add Instagram's **Link** sticker in the open lower area, and point it to:
https://ybnm75.github.io/nectar-flight-garden-guardians/

Optional sticker text: **PLAY THE GAME**
