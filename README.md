# The road ends in a garden

A walk through the way of the cross in 3D, from the first garden at evening, along the old streets of Jerusalem and the fourteen stations, to the tomb and the garden at sunrise. It goes with the homily [The Road Ends in a Garden](https://mjweaver01.github.io/homilies/2026/the-road-ends-in-a-garden/).

Scroll to walk, drag to look around, or use the left and right arrow keys. Music is off until you turn it on.

## What is known and what is not

Each stop says whether it is in the Gospels (nine of the fourteen) or in the church's memory (five). The page's own notes, below the walk, say what is known of each place, what was made up, and where the words come from.

You follow the shadow of Jesus along the road. On the cross He is a shape against the light, and His face is never drawn.

## Working on it

```
npm install
npm run build
npm start
```

`npm run build` writes `index.html`, a single file. The pictures in `stills/` are shown where 3D can't run.

- `src/index.src.html`: the words, the notes and the styles
- `src/scene/story.js`: what happens where along the walk
- `src/scene/music.js`: the music, made by the browser
- `src/figures/sculpt.py`: models the people and writes `src/scene/figures.js`
- the rest of `src/scene/`: the places and the things in them

GitHub Pages serves the root folder of `main`, so a change is live a minute or so after it reaches `main`.

A link that ends in `#at-456` opens the walk at that point (4.56 along its 21 parts).

Drawn with [three.js](https://threejs.org) (MIT License).
