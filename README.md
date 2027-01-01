# Pandukabhaya: The Hunted Prince

පණ්ඩුකාභය: දඩයමට ලක් වූ කුමරු

A story game for the browser, set in Sri Lanka in the 5th century BC.

A prophecy says a princess's son will kill his uncles and take the throne. She hides him at birth. His uncles spend the next thirty years trying to find him. You play the boy, from the age of seven until the day he founds Anuradhapura.

The story follows chapters 9 and 10 of the *Mahavamsa*.

![The title screen](docs/images/title.jpg)

| | |
|---|---|
| ![A prologue painting](docs/images/prologue.jpg) | ![Warning a friend](docs/images/warning.jpg) |
| ![Aba low in the tall grass, with armed men in front of him](docs/images/grass.jpg) | ![What do you tell Sena?](docs/images/choice.jpg) |
| ![Aba guards himself against the hunters at the foot of the mountain](docs/images/mountain.jpg) | ![Aba plays the flute among the camp fires](docs/images/fires.jpg) |
| ![The leaves from which his men eat have turned to gold](docs/images/gold.jpg) | ![Aba and his men among the flags of the brothers](docs/images/brothers.jpg) |

## Status

| Chapter | State |
|---|---|
| 1. The Pond (age 7) | Playable |
| 2. The Herdsmen (age 12) | Playable |
| 3. The Teacher (age 16) | Playable. People have not tried it yet |
| 4. The Golden Leaves (age 20) | Playable. People have not tried it yet |
| 5 to 7 | Planned |

## Run it

Needs [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev      # then open the address it prints
npm test         # plays all four chapters without a browser
npm run build    # makes the finished game in dist/
npm run voice    # records new or changed Sinhala texts (needs uv and ffmpeg)
```

Checks in a real browser are explained in [tools/browser](tools/browser/README.md).

Walk with W A S D, look by dragging the mouse, run with Shift, act with E. Hold Space to dive, or to stay low in the grass. In a fight, hold Space to guard and press E or click to strike. Far from everybody, hold E to draw the bow and let go to shoot. When you lead men, press Q to tell them to stay or to follow. When somebody asks you something, answer with 1 or 2. It also works with touch.

The story is read aloud in Sinhala. In English it is only written.

Each chapter remembers how the earlier ones ended, but every one can be started from the title page.

## Documents

- [docs/SPEC.md](docs/SPEC.md): what we are building, how, and in what order
- [docs/STORY.md](docs/STORY.md): the story, chapter by chapter, and what is chronicle and what is invented

## Credits

- Story: the *Mahavamsa*, chapters 9 and 10
- Fonts: [Abhaya Libre](https://github.com/mooniak/abhaya-libre-font) and [Yaldevi](https://github.com/mooniak/yaldevi-font) by Mooniak, SIL Open Font License
- 3D: [Three.js](https://threejs.org), MIT License
- Voice: made with [SinhalaVITS-TTS-F2](https://huggingface.co/dialoglk/SinhalaVITS-TTS-F2) by Dialog Axiata PLC and the Dialog - University of Moratuwa Research Lab, voice of Sanuki Bentharage, Mozilla Public License 2.0
- All models, paintings and other sounds are made by the code in this repository
