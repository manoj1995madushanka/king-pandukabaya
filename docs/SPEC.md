# Build spec

## 1. The game in one paragraph

A single-player, third-person story game that runs in a web browser with nothing to install. Seven short chapters follow Pandukabhaya from age seven to his crowning. Each chapter teaches one main skill and adds one decision that the ending remembers. A chapter takes 10 to 20 minutes.

The story is in [STORY.md](STORY.md).

## 2. What makes it different

| | Choice |
|---|---|
| **Look** | A temple wall painting come to life: flat earth colours, ink outlines, strong shapes. Not realistic 3D |
| **Hero** | He grows up. Controls and abilities change with his age |
| **Tension** | You are hunted. For the first two chapters you cannot fight at all |
| **Memory** | The game counts who you saved and who you spared, and the ending uses it |

## 3. Technology

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript | Catches mistakes early in a growing codebase |
| 3D | Three.js on WebGL 2 | Mature, small, runs on phones |
| Build | Vite | Fast, simple, outputs plain static files |
| Tests | Vitest | Runs the game rules without a browser |
| Physics | Our own: ground height plus simple round obstacles | The game needs walking and swimming, not tumbling crates |
| Models | Built in code | No licence questions, tiny download, one consistent style |
| Sound | Made in code with Web Audio | Same reasons; recorded voices can come later |
| Saving | Browser local storage | No server, no accounts |

### How the code is split

```
src/
  sim/      Game rules. No graphics, no browser. Fully testable.
  view/     Draws whatever the sim says. Makes no decisions.
  ui/       Menus, subtitles, prompts, touch controls.
  audio/    Sound.
  text/     Every line, in Sinhala and English.
  main.ts   Connects the parts.
```

**The rule that matters most:** `sim/` never imports from the other folders. The sim takes player input and a time step and returns the new state. A test can then play a whole chapter in milliseconds.

## 4. Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrow keys | Left thumb stick |
| Look | Drag the mouse | Drag on the right side |
| Run | Shift | Push the stick fully |
| Dive | Hold Space or C | Hold the dive button |
| Act | E | Act button |
| Pause | Esc or P | Pause button |

## 5. Chapter 1: The Pond

The first thing we build, and the test of whether the game is worth continuing. A perfect run takes about 2 minutes plus the prologue; we expect a first play to take 5 to 8.

### Scenes

| # | Scene | What the player does | Ends when |
|---|---|---|---|
| 1 | **Prologue** | Watches painted panels: the prophecy, the pillar chamber, the basket | Panels finish or are skipped |
| 2 | **Morning** | Walks from the house to the pond | Reaches the bank |
| 3 | **Diving game** | Puts down his shoulder cloth, swims, collects three lotus pods from the bottom | Three pods found |
| 4 | **Two lights** | Follows the gold and blue lights underwater to the hollow tree | Surfaces inside the tree |
| 5 | **The warning** | Sena shouts that armed men are coming. Limited time to warn four friends, take the cloth, and hide | Inside the tree, or time runs out |
| 6 | **The search** | Hides in the hollow tree. Goes under when a man looks in, comes up to breathe when he looks away | The men leave, or he is seen |
| 7 | **Silence** | Climbs out and walks home | Reaches the house |
| 8 | **Epilogue** | Sees who escaped and what it means | Chapter ends |

### Rules

**Breath.** Lasts 14 seconds under water. Refills in about 3 seconds at the surface or inside the hollow tree. At zero the boy is forced up.

**Time to warn.** 50 seconds from Sena's shout until the men arrive. A perfect run needs about 28 of them.

**Warning friends.** Stand near a friend and press Act. He takes his cloth and runs. Four friends, spread around the pond. A careful player can warn all four; a first-time player will probably save two or three.

**The cloths.** The men count the cloths on the bank. If yours is still there, they know one boy is missing, so they look into the tree five times instead of three, for longer, with less time to breathe in between.

**The search.** Men walk round the pond and look into the tree. Before each look there is a clear sign: footsteps, a shadow across the crack, and a drum. Being above water while a man is looking fills a "seen" meter. When it is full, you are caught.

**Being caught.** The screen fades and the scene restarts from the last checkpoint. No violence is shown. Checkpoints: start of scenes 2, 3, 5 and 6.

**Saved for later chapters.** Which friends escaped, and whether the cloth was taken.

### Build steps

Each step is finished when its checks pass. Every step is a separate commit.

**Step 1. Skeleton**
- [x] `npm run dev`, `npm test` and `npm run build` all work
- [x] Automatic checks run on GitHub for every pull request and on `main`

**Step 2. Rules (`sim/`)**
- [x] Ground, pond and obstacles; walking, swimming, diving, breath
- [x] All eight scenes, checkpoints, being caught
- [x] A test plays the whole chapter and saves all four friends
- [x] A test proves that doing nothing gets you caught
- [x] A test proves that leaving the cloth makes the search harder

**Step 3. World (`view/`)**
- [x] Ground, pond, hollow tree, forest, village, in the painted style
- [x] Underwater looks clearly different from above water

**Step 4. People**
- [x] The boy, friends, Sena, the foster-father and the armed men, all animated
- [x] The camera follows without going under the ground

**Step 5. Story on screen (`ui/`, `text/`)**
- [x] Title screen, prologue panels, subtitles, goals, breath and "seen" meters, pause, epilogue
- [x] Sinhala and English, switchable at any time
- [x] Touch controls

**Step 6. Sound and saving**
- [x] Birds, water, footsteps, drums; muffled under water; mute button
- [x] Continue from the last checkpoint after closing the page

**Step 7. Play test**
- [x] The chapter is finished from start to end in a real browser
- [x] No errors in the browser console
- [x] At least 50 frames per second on a 2019 laptop (measured: 60, Radeon Pro 5300M, 1280 x 720)
- [x] First download under 1 MB (measured: 437 KB)
- [ ] A real person plays it start to end without help
- [ ] Tried on a real phone, not only a simulated one
- [ ] A native speaker approves the Sinhala

## 6. Later chapters

Each one gets its own section here, in the same detail, before any code is written.

| Chapter | Main skill | New systems | Decision the ending remembers |
|---|---|---|---|
| 1. The Pond | Swimming, hiding | Breath, being seen | Which friends you warn |
| 2. The Herdsmen | Tracking, stealth on land | Tall grass, noise, dogs | What you tell Sena |
| 3. The Teacher | Sword, bow, recruiting | Combat, followers | Which villages you help |
| 4. The Golden Leaves | Leading men | Small battles | How you treat Pali's family |
| 5. The White Mare | Riding | Horse, chase | The bargain with Cetiya |
| 6. Mount Arittha | Planning | Camp building, siege | Which uncles you spare |
| 7. The City | Ruling | Founding the city | The ending |

## 7. Out of scope for now

Multiplayer, accounts, payments, a phone app, recorded voices, and realistic graphics.

## 8. Risks

| Risk | What we do about it |
|---|---|
| Seven chapters is a lot of work | Chapter 1 must be fun alone before chapter 2 starts |
| Models made in code can look crude | Lean on colour, outline and light; replace single models later if needed |
| The Sinhala may sound unnatural | A native speaker reviews `src/text/` before release |
| Slow phones | Fewer trees and no shadows on small screens |
