# Pocket Bowl

A retro 11-on-11 football game that installs to a phone's home screen and plays offline.
Play it: https://evanweaver25.github.io/pocket-bowl/

On an iPhone: open that address in Safari, tap Share, then Add to Home Screen.

## Layout
- `index.html`, `css/`, `js/` - the game. How it is put together is in [GAME.md](GAME.md).
- `app/` - only for the installable app: manifest, icons, font, offline worker, update button and the saves screen.
- `build.mjs` - puts the two together into `docs/`, which GitHub Pages serves (Settings, Pages, branch `main`, folder `/docs`).

## Releasing a change
    node build.mjs 1.0.1   # a new version number; then commit everything, docs/ included, and push

Phones notice the new version the next time the game is opened with a signal, and show UPDATE NOW on the title screen.

The font is Press Start 2P, under the SIL Open Font License (`app/fonts/OFL.txt`).
