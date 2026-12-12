# Joel Choy | Command Deck

[Open the live Command Deck tour](https://choyjohim-hash.github.io/command-deck/)

[Cinematic campus](https://choyjohim-hash.github.io/command-deck/cinema.html) · [Operator suite](https://choyjohim-hash.github.io/command-deck/deck-world/cinema.html) · [55% challenge](https://choyjohim-hash.github.io/command-deck/challenge/)

See [cinematic build notes](room3d/CINEMA.md) for the separate preview bundles and lighting captures.

Command Deck is a first-person engineering portfolio. Start in reception, then walk through the glass doors to the workshop forecourt or head into the control room. The tour also connects to a listening room, trophy room and pool terrace. In the control room, adjust the simulated tank and watch its live trend and alarms. Project write-ups are accessible from the landing page.

Run `python serve-room.py` from the repository root to open a local preview. The static site is in `dist/`. To rebuild the 3D bundle, run `npm install` and `npm run build` from `room3d/`.

GitHub Pages serves the contents of `dist/` from the `gh-pages` branch. Model and material credits are in [dist/models/SOURCES.txt](dist/models/SOURCES.txt) and [dist/materials/SOURCES.txt](dist/materials/SOURCES.txt). The listening room lists the photograph credits.

The forecourt and pool terrace use [Dylan Sissonâ€™s CC0 Pixar campus photograph](https://www.dylansisson.com/objects/hdris/), tone-mapped and compressed for the web.
