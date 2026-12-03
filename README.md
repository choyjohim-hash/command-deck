# Joel Choy | Command Deck

[Open the live Command Deck tour](https://choyjohim-hash.github.io/command-deck/)

Command Deck is a first-person engineering portfolio. Start in reception, then walk through the glass doors to the workshop forecourt or head into the control room. The tour also connects to a listening room, trophy room and pool terrace. In the control room, adjust the simulated tank and watch its live trend and alarms. Project write-ups are accessible from the landing page.

Run `python serve-room.py` from the repository root to open a local preview. The static site is in `dist/`. To rebuild the 3D bundle, run `npm install` and `npm run build` from `room3d/`.

GitHub Pages serves the contents of `dist/` from the `gh-pages` branch. Model and material credits are in [dist/models/SOURCES.txt](dist/models/SOURCES.txt) and [dist/materials/SOURCES.txt](dist/materials/SOURCES.txt). The listening room lists the photograph credits.

The forecourt and pool terrace use [Dylan Sisson’s CC0 Pixar campus photograph](https://www.dylansisson.com/objects/hdris/), tone-mapped and compressed for the web.
