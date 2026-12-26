# Pandukabhaya: The Hunted Prince

පණ්ඩුකාභය: දඩයමට ලක් වූ කුමරු

A story game for the browser, set in Sri Lanka in the 5th century BC.

A prophecy says a princess's son will kill his uncles and take the throne. She hides him at birth. His uncles spend the next thirty years trying to find him. You play the boy, from the age of seven until the day he founds Anuradhapura.

The story follows chapters 9 and 10 of the *Mahavamsa*.

![The title screen](docs/images/title.jpg)

| | |
|---|---|
| ![A prologue painting](docs/images/prologue.jpg) | ![Warning a friend](docs/images/warning.jpg) |

## Status

| Chapter | State |
|---|---|
| 1. The Pond (age 7) | Playable |
| 2 to 7 | Planned |

## Run it

Needs [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev      # then open the address it prints
npm test         # plays the whole chapter without a browser
npm run build    # makes the finished game in dist/
```

Walk with W A S D, look by dragging the mouse, run with Shift, dive by holding Space, act with E. It also works with touch.

## Documents

- [docs/SPEC.md](docs/SPEC.md): what we are building, how, and in what order
- [docs/STORY.md](docs/STORY.md): the story, chapter by chapter, and what is chronicle and what is invented

## Credits

- Story: the *Mahavamsa*, chapters 9 and 10
- Fonts: [Abhaya Libre](https://github.com/mooniak/abhaya-libre-font) and [Yaldevi](https://github.com/mooniak/yaldevi-font) by Mooniak, SIL Open Font License
- 3D: [Three.js](https://threejs.org), MIT License
- All models, paintings and sounds are made by the code in this repository
