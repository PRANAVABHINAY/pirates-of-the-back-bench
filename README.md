# Pirates of the Back Bench

A funny 3D browser game with six missions of food shooting, racing and rocket flight, set at the fictional Sri Chaos Institute of Technology, Bengaluru. The college and all its staff are made up.

## Play it on your computer

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block JavaScript modules on `file://` pages.

## Files

- `js/data.js`: characters, dialogue, missions and tuning
- `js/core.js`: 3D models, sky, lights and particles
- `js/shoot.js`, `js/drive.js`, `js/fly.js`: the three game engines
- `js/main.js`: menus, story, controls and saving
- `js/audio.js`: music and sound effects, all synthesised

Crew names and photos added in the game stay in the player's browser and are not part of this repository.

## Credits

[three.js](https://threejs.org) (MIT), and the Baloo 2 and Shrikhand fonts (SIL Open Font License).

## Updating the live site

Run `./release.sh N` with the next version number before you push, so browsers load the new files together.
