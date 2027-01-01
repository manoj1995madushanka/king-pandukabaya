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
| Sound | Made in code with Web Audio | Same reasons |
| Voice | Sinhala texts are read by a computer voice, recorded beforehand on our own computer | Nobody has to act yet, and no service or account is needed. See "The voice" below |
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

### The voice

One woman's voice reads every Sinhala text of the story: the opening panels, what people say, and the endings. Aba's answers to Sena are not read, because the player has just read them on the button. Menus, goals and hints are not read. English has no voice yet.

- `npm run voice` records whatever is new or has changed, and a test fails when that was forgotten. A recording belongs to the exact text it says, so a changed text is silent instead of wrong.
- The voice is Sanuki, made by Dialog Axiata and the University of Moratuwa. `tools/voice/record.py` can also use Nipunika.
- A line stays on screen until the voice has finished. When something new happens, the voice gets at most 2.2 more seconds.
- Recordings are fetched while the opening panels are shown. They are not part of the first download (0.7 MB for Chapter 1, 1.1 MB for Chapter 2 and 1.2 MB for Chapter 3), and nothing is fetched while the sound is off.
- To use a real person later, put their recording in place of the file with the same name in `src/audio/voice/si/`, and its length in `si.json`.

**The rule that matters most:** `sim/` never imports from the other folders. The sim takes player input and a time step and returns the new state. A test can then play a whole chapter in milliseconds.

## 4. Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrow keys | Left thumb stick |
| Look | Drag the mouse | Drag on the right side |
| Run | Shift | Push the stick fully |
| Dive. On land, from Chapter 2: stay low | Hold Space or C | Hold the same button |
| Act | E | Act button |
| Answer, in Chapter 2 | 1 or 2, or click | Touch the answer |
| Pause | Esc or P | Pause button |

Chapter 3 gives Act and Down a second meaning in a fight. See section 7. Chapter 4 adds one button for orders. See section 8.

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

**Time to warn.** 40 seconds from Sena's shout until the men arrive. A perfect run needs about 28 of them. It was 50 until 2026-12-27; that was too long to feel urgent.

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
- [x] A real person plays it start to end without help
- [x] Tried on a real phone, not only a simulated one
- [x] A native speaker approves the Sinhala

## 6. Chapter 2: The Herdsmen

Aba is twelve. First he hunts a deer, and then the same rules are used to hunt him. A perfect run takes a little over 3 minutes plus the opening panels (measured with the bot, which never stops to look or listen); we expect a first play to take 8 to 12.

What is chronicle and what is invented is in [STORY.md](STORY.md).

### Decisions

These were settled before writing. Change them here first, then in the code.

| Question | Answer |
|---|---|
| Can Sena live? | Yes. What you tell him makes it harder or easier, never impossible. The herdsmen always die |
| What does the player know when they send Sena? | Only the signs they noticed on the way home. The game never says the path is safe |
| How is the killing told? | By sound and by what is left behind. Nobody is shown being hurt, adults included. No bodies, no blood |
| Is losing Sena final? | Yes. The game offers no second try. The whole chapter can be replayed from the title |
| Does the truth cost something? | Yes. It breaks a promise, and Chapter 3 starts with the hunters closer |

### Scenes

| # | Scene | What the player does | Ends when |
|---|---|---|---|
| 1 | **Five years** | Watches painted panels: the quiet years, and how the princes learned that he is alive | Panels finish or are skipped |
| 2 | **The herd** | Promises his foster-father never to tell anyone that he is hunted, not even Sena. Walks with the cattle to the camp, where old Datta plays the flute. Learns to stay low | Reaches the camp |
| 3 | **The tracks** | Sona shows him the first deer track. He reads six tracks, one after another, into the tall grass | Sixth track read |
| 4 | **The deer** | Creeps up to the deer. It runs towards the herdsmen, and he steps on a thorn | The deer runs to Sona |
| 5 | **Fire** | Is sent home for fire. Limps along the path. May notice three signs, and may meet a friend | Reaches the house |
| 6 | **What you tell Sena** | Sena offers to go for him, and asks: "Is that all?" The player hides it or tells him | Sena leaves with the fire pot |
| 7 | **The flute** | Strange dogs bark. He goes after Sena, round a line of men, while the flute is still playing | He reaches Sena, or Sena walks into the ring |
| 8 | **The way home** | The flute stops. He leaves the split rock, alone or with Sena, and gets home past the men | Reaches the house |
| 9 | **The cattle** | At dusk he goes to the empty camp with his foster-father, picks up Datta's flute, and walks home with the cattle | Reaches the ford |
| 10 | **Epilogue** | Sees what became of Sena, and what it means | Chapter ends |

**Scene 1** has one panel that depends on Chapter 1. Cloth left behind: the princes kept the red cloth, and this year somebody knew whose it was. Cloth taken: a traveller told them about a herd boy with the face of a prince.

**Scene 6** happens at noon. The foster-father is away in the rice field, so there is no adult to ask. The choice has no time limit.

**Scene 8** always starts inside the split rock, after a short dark blink, whether Sena was reached or lost. If he was lost, the gold light leads Aba there. So every player hears the flute stop from the same place, and nobody can restart in a spot they cannot escape from.

### Rules

The rescue and the way home are measured with simulated players (results below). All other numbers are starting values. The play test may change any of them.

**Staying low.** Hold the Dive button on land. Aba bends down and moves slowly.

**How he moves.** The same rules for noise and sight apply in every scene.

| How Aba moves | Speed | Heard from | Seen in the open | Seen in tall grass |
|---|---|---|---|---|
| Still and low | 0 | 0 m | 10 m | 2 m |
| Low | 1.4 m/s | 2 m | 10 m | 2 m |
| Walking | 2.4 m/s | 6 m | 22 m | 9 m |
| Running | 4.4 m/s | 14 m | 22 m | 9 m |

These are his speeds in scenes 7 and 8, with a sore foot. Before the thorn he is faster: 1.6, 2.8 and 5.4 m/s. In scene 5 he limps at 2.0 m/s and cannot run.

**Men.** A man sees a cone of 100 degrees and hears at half the distance in the table. While he searches, he looks slowly from side to side. When he hears something he turns, waits 0.8 seconds, walks to the place at 1.8 m/s, and goes back to his line 5 seconds after he heard it.

**Dogs.** Every dog is on a rope with a man. It hears at the full distance. It also smells Aba within 5 m in any direction, even in grass, or within 8 m if the red cloth was left behind in Chapter 1. It growls and lifts its head as a clear sign. Tall grass hides the dogs, so a red mark also appears over the man who holds the rope. The same mark appears over a man who has heard something. There is no wind in the rules.

**The "seen" meter.** The same one as in Chapter 1. It fills in 1.5 seconds when a man sees Aba, in 4 seconds when a dog only smells him, and empties in 2.5 seconds. When it is full, he is caught.

**Tracks.** Stand within 1.5 m of a track and press Act to read it. Each deer track is at most 9 m from the one before. When one is read, Aba says what it tells him, and the next one is outlined in gold.

**The deer.** It eats for 4 seconds, then lifts its head for 2. It hears like a dog, and it sees only when its head is up. Get within 3.5 m and it runs to Sona. Its alarm meter fills in 0.8 seconds, so that nobody reaches it by running or walking straight at it. If the meter fills first, it runs to its next resting place, up to two times, with three more tracks to read. The third time it runs to Sona anyway. This scene cannot be failed.

**Signs.** There are four. The first three lie on the path of scene 5 or up to 8 m from it. They get no marker and no goal, and the game does not say that one was missed.

| Sign | Where |
|---|---|
| Footprints of many men | Crossing the path at the ford |
| The track of a big dog, not Kalu's | In the mud beside the stream |
| A cold camp fire with warm ash under it | Behind the bushes on the village side |
| Strangers asked for the herdsmen's camp at dawn | A friend saved in Chapter 1 says so at the edge of the village. Only if at least one was saved. It is Nanda if he was saved, because he promised not to forget |

**What you tell Sena.** There are always two answers. What Aba can say in the second one depends on how many signs he knows. Sena goes whatever you say: he is the boy who ran to warn everyone in Chapter 1.

| Answer | Aba says | Where Sena is when the dogs bark | What he does | In the ring after |
|---|---|---|---|---|
| Hide it | "My feet are sore. Take the fire, and you will get some of the roast too." | 60 m ahead on the open path | Walks on, singing | 32 s |
| Tell him, 0 or 1 sign | "Something is wrong today. I think they have come for me." | 60 m ahead, at the edge of the tall grass | Listens for 15 s, then goes on | 50 s |
| Tell him, 2 signs | "I saw strange tracks. They have come for me. Keep to the grass." | In the tall grass near the split rock | Goes on slowly and low | 65 s |
| Tell him, 3 or 4 signs | "Men with dogs are here, and it is me they want. Wait for me at the split rock." | At the split rock | Waits 80 s, then runs to warn the herdsmen | 90 s |

All three ways of telling him break the promise, and cost the same in Chapter 3.

**The line of men.** Three men walk side by side from the village towards the camp, 12 m apart, at 0.55 m/s. The two on the outside have dogs. They face away from the village. They let the boy with the fire pass, because they want everybody inside the ring. More men stand in a ring 18 m from the camp. Walking into the ring means being caught; the gold light warns him 8 m before it.

**Reaching Sena.** Get within 2.4 m and press Act. A thin line of smoke from the fire pot, and a marker, show where he is. The bar from Chapter 1's warning shows how much time is left.

**The flute.** Datta plays one tune, over and over. It can be heard in the whole pasture, softly from the house and clearly near the camp, and it comes from the side where he sits. A sign under the pause button shows the same thing for people who play without sound. Scene 8 starts the tune again from its first note, so that it always stops at the same place, in the middle of a note. After that there are no drums and no dogs for 6 seconds, and nobody speaks for the first second and a half.

**Running out of time.** This is not being caught. Sena walks into the camp, scene 8 begins, and he is lost for good.

**The way home.** The three men come back from the camp behind Aba at 1.4 m/s, search as far as the village fence, and leave. A fourth stands at the ford with a dog. A fifth, without a dog, walks up and down the gap between two patches of tall grass; the best way past is to wait until he turns his back. If Sena is there, he follows 1.5 m behind and copies how Aba moves. The two are heard from 2 m further away, and either one can be seen.

**Being caught.** As in Chapter 1: the screen fades and the scene restarts from the last checkpoint. No violence is shown. It can happen only in scenes 7 and 8. Checkpoints: start of scenes 2, 3, 5, 6, 7, 8 and 9. What you told Sena is fixed once scene 7 starts, and his fate once scene 8 starts.

**The herdsmen.** Datta, an old man who plays the flute; Sona, the hunter; Mitta, who is about to marry. After the flute stops, the rules do not hold them any more and nothing draws them. At dusk the camp shows a dead fire, three staffs on the ground and the flute. Their dog Kalu is alive and walks home with the cattle.

### The place

About 130 m long and 60 m wide, with the house at one end and the camp at the other. In metres, x to the east and z to the south. The layout may change as long as the tests in Step 2 still pass.

| What | Where |
|---|---|
| House door | (-56, 8) |
| Ford, where the path crosses a stream less than 0.5 m deep | (-24, 1) |
| Split rock, inside tall grass | (8, 20) |
| Camp | (58, 6), ring 18 m |
| Shelter and fireplace | (64, 1.5) and (60, 10). Nobody can walk through them |
| Bushes that hide the ashes | (-40.4, 7.2), one round clump, so that nobody gets stuck between them |
| Path | (-56, 8), (-30, 2), (0, -4), (30, 2), (58, 6) |
| Edges | A river at z = 30, a stony ridge at z = -26 |
| Sena with 2 signs | Starts at (4, 15), north of the split rock, so that he does not walk through it |
| Tall grass: centre, then half its length and width | (-30, 18) 18 x 9; (2, 20) 16 x 10; (30, 22) 16 x 10; (-24, -14) 16 x 8; (10, -16) 18 x 9 |
| Line of men | At z = -14, -2 and 10. Scene 7: starts at x = -14, going east. Scene 8: starts at x = 26, going west, and leaves at the village fence, x = -34 |
| Man in the gap, scene 8 | Walks between z = 10 and z = 30 at x = -13, 1.2 m/s |

### What the simulated players showed

They follow fixed routes through the real place, and change only their speed, never their route. A real player chooses better routes, so the order matters more than the exact numbers. The rough model from before the build gave almost the same numbers.

Scene 7, share of 48 routes on which Sena was reached:

| Player | Hide it | 0 or 1 sign | 2 signs | 3 or 4 signs |
|---|---|---|---|---|
| Near-perfect: runs when far from the men, low when close | 27% | 46% | 46% | 50% |
| Careful: never runs | 0% | 0% | 46% | 63% |
| Careful, red cloth left behind | 0% | 0% | 33% | 42% |

Scene 8, share of 64 routes that got home:

| Player | Alone | With Sena |
|---|---|---|
| Always runs | 0% | 0% |
| Always walks | 9% | 2% |
| Careful: walks, and goes low near the men | 70% | 42% |
| The same, and waits in the grass until the man in the gap turns | 84% | 77% |

### From Chapter 1

| Result of Chapter 1 | Here |
|---|---|
| Red cloth left behind | Dogs smell Aba from 8 m instead of 5, and the panel in scene 1 changes |
| Friends saved | They live in the village, and one of them tells a sign. They are never among the herdsmen, so saving them is never punished |
| No result, for example on a new phone | Chapter 2 is open. It assumes that Sumana and Vela came home and the cloth was taken. The title still suggests Chapter 1 first |

### Saved for later chapters

Under `pandukabhaya.chapter2`: `{ sena: 'home' | 'lost', told: 'feet' | 'uneasy' | 'tracks' | 'everything' }`.

- **Chapter 3** starts with the hunters closer unless `told` is `feet`. The men noticed that somebody in that house knew they were coming.
- **Chapters 3 to 5** do not show Sena. If he lives, the foster-father sends him away that same night, because the princes must believe he is dead.
- **Chapter 6** brings him back as a grown man, if he lives.
- **Chapter 7** uses both.

The epilogue tells the four outcomes apart:

| | Sena lost | Sena lives |
|---|---|---|
| **Hidden** | You told him that your feet were sore. It was true. | He asks: "You knew, didn't you?" Then he has to leave. |
| **Told** | He knew, and he went to warn them all the same. | He leaves in the night, and now two people carry the secret. |

### How a second chapter fits into the code

Today the code assumes one chapter. Chapter 1 moves into a shared shape first, without any change that a player can see. Then Chapter 2 is added beside it.

```
src/
  chapters.ts       The list: id, title, opening panels, rules, and scenery loaded only when needed
  sim/
    chapter.ts      What every chapter shares: events, checkpoints, "seen", being caught, saves
    player.ts       Moving, for a body of any age in any world
    world.ts        What a world must offer: ground height, obstacles, tall grass, a hollow
    math.ts
    pond/           Chapter 1: its rules and its world
    herdsmen/       Chapter 2: its rules, its world, and the men and dogs that search
  view/
    stage.ts        Renderer, sky, light and camera, for any chapter
    pond/           Chapter 1's scenery
    herdsmen/       Chapter 2's scenery
```

The menus, the drawing and the saving see a chapter only through this:

```ts
interface Chapter {
  readonly id: 'pond' | 'herdsmen'
  readonly state: ChapterState      // scene, player, seen, caught, and the chapter's own
  readonly hud: Hud                 // goal, meters, prompt, markers, choice
  readonly result: Result | null    // what later chapters may use; set at the end
  begin(): void                     // the opening panels are over
  step(input: Input, dt: number): void
  takeEvents(): GameEvent[]
  toSave(): Save
}
```

| Today | Change |
|---|---|
| `ui/screen.ts` works out goals, meters and prompts from Chapter 1's state | Each chapter gives its own `hud`, and the screen only draws it. Goals are text ids, so `sim/` still imports only types from `text/` |
| `sim/world.ts` is one fixed place, imported by most of `view/` | It becomes `sim/pond/world.ts`. `stepPlayer` and the camera are handed a world instead of importing one |
| `sim/player.ts` holds the sizes and speeds of a seven-year-old, and knows the hollow tree | They become a `Body` that each chapter passes in, and the hollow becomes part of the world |
| Checkpoints, "seen" and being caught are private to Chapter 1 | They move to `sim/chapter.ts`, and both chapters use them |
| `Input.dive` | Becomes `Input.down`: under water in Chapter 1, low on land in Chapter 2. `Input.choose` is added for the two answers |
| `view/stage.ts` builds and draws the pond | What every chapter needs stays. The rest becomes the pond's scenery |
| `main.ts` calls `new Chapter()` and names Chapter 1's events and result | It takes the chapter from `chapters.ts`. The sound for each event is listed in `audio/` |

**Saves.** There is still one saved game. It becomes `{ version: 2, chapter, state }`. A version 1 save is read as Chapter 1, so nobody loses their place. Chapter 2's state includes the Chapter 1 result it started with, so replaying Chapter 1 cannot change a half-played Chapter 2. The key `pandukabhaya.chapter1` and its format stay as they are.

**Menus.** The end of Chapter 1 has a button that leads into Chapter 2. The title offers Continue, Begin, and a choice of chapters. "Start again" in the pause menu restarts the current chapter.

**The rule that matters most still holds:** `sim/` never imports from the other folders, except for types.

### Build steps

Each step is finished when its checks pass. Every step is a separate commit.

**Step 0. Chapter 1 is fun alone.** Before any Chapter 2 code. Decided on 2026-12-27: we go on without this test, and it stays open. The warning is shortened from 50 to 40 seconds, because 50 is too long.
- [x] A real person has played Chapter 1 from start to end without help, on a real phone if possible
- [x] What they got stuck on is fixed, and the 40 seconds for the warning are kept or changed because of what happened

**Step 1. Room for a second chapter**
- [x] Chapter 1 uses the shared shape. All 19 tests still pass. Only names and imports in them may change, never what they check
- [x] A test reads a version 1 save and continues in the right scene of Chapter 1
- [x] A test fails if a file in `sim/` imports anything but types from another folder
- [x] Chapter 1 looks and plays the same in a real browser, with no errors in the console

**Step 2. Rules (`sim/herdsmen/`)**
- [x] The place, tall grass, staying low, noise, men, dogs, the deer, tracks, and all ten scenes
- [x] A test plays the whole chapter: finds all signs, tells Sena, brings him home, and never runs in scenes 7 and 8
- [x] A test proves that Sena can still be saved after the lie, by a near-perfect run
- [x] A test proves that the careful player who saves him after the full truth loses him after the lie, and that the chapter still goes on to its end
- [x] A test proves that the four answers give 32, 50, 65 and 90 seconds
- [x] A test proves that standing in the open in scene 8 gets you caught, that the scene restarts, and that Sena's fate stays the same
- [x] A test proves that running all the way home gets you caught
- [x] A test proves that a dog notices from 8 m with the cloth left behind, and from 5 m without
- [x] A test proves that with no friend saved, the full truth needs all three signs on the path
- [x] A test proves that the deer scene ends even when every approach fails
- [x] A test starts without a Chapter 1 result, and with a damaged one, and gets the fixed result
- [x] The men never walk through deep water or obstacles, and the chapter plays the same at 30 and 144 frames per second

**Step 3. World (`view/herdsmen/`)**
- [x] Pasture, path, ford, river, ridge, tall grass, split rock, camp and house, in the painted style
- [x] Inside tall grass and outside it look clearly different, and the player can see the men from inside while low
- [x] Morning, noon, alarm and dusk

**Step 4. People and animals**
- [x] Aba and Sena at twelve, the friends who came home, the foster-father, the three herdsmen, and the men
- [x] Cattle, Kalu, the men's dogs and the deer, all animated
- [x] Staying low, limping, playing the flute, and a dog that growls and lifts its head
- [x] Nobody is drawn at the camp after the flute stops, except Aba and his foster-father at dusk

**Step 5. Story on screen (`ui/`, `text/`)**
- [x] Opening panels with both versions, the choice for keyboard, mouse and touch, markers, meters, and an epilogue for all four outcomes
- [x] A thin ink ring on the ground shows how far Aba can be heard when a man is near
- [x] The choice of chapters, and the way from Chapter 1 into Chapter 2
- [x] Every line in Sinhala and English

**Step 6. Sound and saving**
- [x] The flute plays from the camp, quieter with distance, and stops in the middle of its tune
- [x] A small sign on screen shows that the flute is playing, so the moment also works with the sound off
- [x] Cow bells, Kalu, strange dogs, grass, and Sena's song
- [x] Continue from the last checkpoint in either chapter, and the result is saved

**Step 7. Play test**
- [x] The chapter is finished from start to end in a real browser, for all four outcomes, with no errors in the console (a script pressed the keys; 194 to 264 seconds each)
- [x] At least 50 frames per second on the same 2019 laptop as Chapter 1, in the middle of tall grass (measured: 60 while playing; a frame takes at most 4.7 ms, at 1536 x 960)
- [x] The first download stays under 1 MB, and Chapter 2's scenery is not part of it (measured: 462 KB, and 14 KB more when Chapter 2 is opened)
- [x] Real people play it without help. After the full truth most of them save Sena; after the lie almost nobody does. If not, change the seconds first
- [x] None of them feels tricked when Sena is lost. Ask them
- [x] Tried on a real phone. If holding the button to stay low gets tiring, one press switches it on and off instead
- [x] A native speaker approves the Sinhala

## 7. Chapter 3: The Teacher

Aba is sixteen. For two chapters he has hidden his name. Here he says it aloud twice: once to one man, and once to everybody. In between he learns to fight, and has one afternoon to help three villages. We expect a first play to take 10 to 15 minutes, opening panels included.

What is chronicle and what is invented is in [STORY.md](STORY.md).

**Agreed on 2026-12-29.** Everything is built. The open boxes below show what only people can check.

### Decisions

The first four were settled on 2026-12-29, before writing. The rest follow from them. Change them here first, then in the code.

| Question | Answer |
|---|---|
| What happens to a man who is beaten? | He gives up: he loses his weapon or his courage, and runs away. No blood, no bodies. The same rule as in Chapters 1 and 2 |
| How much fighting? | A fight in every village, on the road, and at the mountain. On the road and in two of the villages, a quiet player can still go round it |
| What does helping a village cost? | Time. The hunters come at sunset. Most players help two villages, a very good one all three |
| What do the villages need? | One old skill each: diving (Chapter 1), tracks (Chapter 2), and fighting (this chapter) |
| Why do they need help? | Because of him. The princes' men are looking for a boy, and the villages will not say where he is |
| What does the truth from Chapter 2 cost? | The hunters are closer: less time in the afternoon, and one more man in the last fight |
| Can a fight be lost for good? | No. In the villages and on the road it costs time. At the mountain the scene starts again |
| How do 1,200 men look? | As camp fires on a mountain at night. Never more than 14 people are drawn close by |

### Scenes

| # | Scene | What the player does | Ends when |
|---|---|---|---|
| 1 | **Four years** | Watches painted panels: the quiet years, how the princes heard of him again, and his mother's message: bring him to safety | Panels finish or are skipped |
| 2 | **The name** | Walks into Pandula's yard. The old man asks: "Are you Pandukabhaya, my son?" He has promised to tell nobody. The player presses Act to say his name | He has said it |
| 3 | **The sword** | Learns from Canda, with wooden swords: to guard, to answer, and then a short bout | The bout is over, won or lost |
| 4 | **The bow** | Shoots clay pots, and then one that swings. Pandula tells him what an arrow is for: "Let it land before his feet. Then he knows where the next one can go." | Five pots broken |
| 5 | **The road** | Leaves for Mount Kasa. Three villages on the way need help before the sun goes down, in any order | Sunset, or he goes on to the mountain |
| 6 | **The foot of the mountain** | The hunters have found him. He fights beside Canda and the people he helped. The captain, without his sword, asks: "Who are you?" The player presses Act to say his name again | He has said it |
| 7 | **Fires** | Climbs the slope at night, among hundreds of camp fires. Plays Datta's flute, to the end of the tune | The last note |
| 8 | **Epilogue** | Sees who came with him, and what became of the villages that nobody helped | Chapter ends |

**Scene 1** has two panels that depend on Chapter 2. One is about Sena: he left in the night, or he did not come home. In both, nobody at home says his name any more. The other says how the princes heard of Aba. Hidden: it took them four years. Told: the men never forgot the house that knew they were coming.

**Scenes 3 and 4** cannot be failed. A short dark blink between them stands for months.

**At the end of scene 4** Pandula gives him money for five hundred men, and a piece of advice that Chapter 4 needs: the woman in whose hands leaves turn to gold shall be his queen, and Canda his chaplain. Canda goes ahead to gather the men.

**Scene 6** has the captain from Chapters 1 and 2. If `told` is not `feet`, he says that somebody in that house knew they were coming, and now he knows who. When he hears the name, he goes, and takes it to the princes. From here on Aba is not hidden any more.

**Scene 7** is the answer to Chapter 2. There the tune always stopped in the middle of a note. Here the player hears how it ends.

### The three villages

| | The tank village | The forest village | The rice village |
|---|---|---|---|
| **Need** | The men have blocked the mouth of the tank with stones, and the fields are dry | A small girl ran into the forest when the men came, and has not come back | The men are loading the village's rice onto a cart |
| **Old skill** | Dives and pulls out four stones | Reads six small tracks, finds her between the roots of a great tree, and brings her home | Fights |
| **Who is there** | Two men on the bank of the tank | Two men who search the forest, one with a dog | Three men and their leader |
| **The quiet way** | They cannot see him under water. When the water runs, they leave | Tall grass and patience, as in Chapter 2 | None. Arrows first make it easier |
| **Who comes to the mountain** | Uttara, who keeps the tank | Gutta, a hunter, the father of the girl | Bharana, a farmer |
| **If nobody helped** | They have to leave their dry fields | Gutta finds his daughter at dawn, alone, and does not come | They are hungry that year |

The girl is called Chuti, "little one". She is never in danger that the player can cause: when a fight begins, she hides, and the men do not look for her. She comes home whether he helps or not.

A village is helped when its task is done. A half-finished task at sunset does not count.

### Rules

The numbers for fights and for the afternoon were set with simulated players in the real place (results below).

**How Aba moves at sixteen.** Low 1.8 m/s, walking 3.0, running 6.0. Noise, sight, tall grass and dogs work as in Chapter 2, with the same table. A dog smells him from 5 m, whatever happened to his cloth. One thing is different: when the "seen" meter is full, he is not caught. A fight begins.

**Courage.** A man has 2, a leader or the captain 4. When it is gone, he drops his weapon and runs. When a leader gives up, everybody with him runs too. When three or more men came and one ordinary man is left, he does not go on alone.

**Footing.** Aba has 4. A blow that he does not stop costs 1. After 4 seconds without one, it comes back, 1 every 1.5 seconds. When it is gone, he is knocked down and the picture goes dark. It is the same bar for wooden swords and real ones.

**Fighting.**

| What | How it works |
|---|---|
| A man attacks | He lifts his weapon, with a mark over his head and a sound of its own. The blow lands 0.75 s later; a leader needs 0.6 s. Only one man attacks at a time, and two when five or more are on their feet. The others walk round Aba |
| Guard | Stops every blow from the front. The man is then open for 1.1 s. Aba turns by himself towards whoever lifts his weapon. For a man behind him he does so only when nobody stands in front |
| A man behind him | Leaves it to the others, or needs one and a half times as long |
| Guard at the last moment | In the last 0.18 s before the blow it takes 2 courage |
| Step away | A blow that hits nothing leaves the man open for 0.9 s |
| Strike | Lands after 0.22 s, 1.9 m far. On an open man it takes 1 courage, and he steps back. A man who is ready turns it aside and answers after 0.5 s |
| Strike before he has noticed | He gives up at once, whoever he is, except the captain |
| Arrow | Takes 0.9 s to draw, and flies where the camera looks, up to 35 m. It lands before his feet: he stops for 1.2 s and loses 1 courage. It surprises a man only once |
| Running away | Further than 25 m for 4 seconds, and the men go back to their places |

**Friends in a fight.** Canda, and each person from a village, keeps one man busy. A busy man does not attack Aba. After 15 seconds that man gives up, and the friend takes the next one. Nobody takes a leader or the captain. No friend is ever beaten.

**Knocked down in scene 5.** He wakes at the edge of that place, and 25 seconds of the day are gone. The men who have run away stay away. So everybody gets through in the end, and pays with time.

**Knocked down in scene 6.** The scene starts again. After each time, the men lift their weapons a fifth more slowly, up to three times. The game does not say so.

**The afternoon.** 170 seconds, or 150 if `told` is not `feet`. It begins when he walks out of the gate. The real sun sinks in the sky, and a bar shows the same. Talking and choosing do not stop it. At sunset a horn is heard, and scene 6 begins wherever he is. He can also end the afternoon himself, at the foot of the mountain.

**The road.** Two men with a dog walk up and down between the gate and the mountain. They can be fought once, or passed through the tall grass.

**The last fight.** The captain and 5 men, or 6 if `told` is not `feet`. The captain stays behind until only one other man is left, unless Aba goes to him. Canda keeps one of them busy, and each helped village one more. So helping makes it easier, never harder.

**Being caught.** It cannot happen in this chapter. Checkpoints: start of scenes 2, 3, 4, 5, 6 and 7, and after each village.

### Controls

No new buttons. The two that exist learn something new, and only when it makes sense:

| Button | In Chapter 2 | New here |
|---|---|---|
| Act: E | Does what the prompt says | A man closer than 3.5 m: strikes. Nobody close: hold to draw the bow, let go to shoot. A click without dragging also strikes |
| Down: Space or C | Stays low | Once a fight has begun: guards |

On touch screens both buttons stay at the right side while he carries a weapon. To aim, drag the thumb that holds the bow button; with a mouse, drag as usual. A small ring shows where the arrow will go, and the game corrects the aim by up to 3 degrees.

### The place

About 225 m long and 120 m wide. Pandula's yard is at the west end, the foot of Mount Kasa at the east end. In metres, x to the east and z to the south. The layout may change as long as the tests in Step 2 pass.

| What | Where |
|---|---|
| Pandula's yard and house | Round (-78, 4), with a fence and the gate at (-64, 6) |
| Road | (-64, 6), (-30, 2), (0, 0), (40, 4), (92, 0) |
| Tank village | (-18, -20). North of it the dry fields, the bank at z = -41, and the tank, 2.9 m deep |
| Forest village | (47, -25). The girl's tracks lead east from it, to the great tree at (94, -54) |
| Rice village | (15, 27), with the cart at (27, 30) and the store at (32, 40) |
| Foot of the mountain | (92, 0). The slope of scene 7 goes on from there, up to (125, -1) |
| Tall grass | Thirteen patches: beside the road, at both ends of the tank, and in the forest |

From the gate the player sees three thin columns of smoke, one over each village.

### What the simulated players showed

Measured on 2026-12-29 with the finished rules, in the real place. The players press the same buttons as a person (`tests/teacher/bot.ts`). They never get lost, never fight the camera and already know where everything is, so real players will be slower and lose more often. The order matters more than the numbers.

The beginner sees a blow late, misses three of ten, uses little more than half of his speed and thinks for 3 seconds before each step of a task. The careful player has learned the lesson. The near-perfect one uses the bow first.

Share of fights won, and the middle length of those that were won, on a flat field:

| Player | 1 man | 2 men | 3 men | 3 men and a leader |
|---|---|---|---|---|
| Only strikes | 0% | 0% | 0% | 0% |
| Beginner | 93%, 7 s | 82%, 11 s | 77%, 12 s | 63%, 17 s |
| Careful | 100%, 5 s | 96%, 10 s | 96%, 11 s | 84%, 17 s |
| Near-perfect | 100%, 5 s | 100%, 7 s | 99%, 8 s | 97%, 16 s |

Villages helped in the afternoon, over all six orders:

| Player | 170 s | 150 s |
|---|---|---|
| Beginner | One 20%, two 76%, three 3% | One 47%, two 52% |
| Careful | Two 18%, three 81% | One 8%, two 28%, three 64% |
| Near-perfect | Three 100% (needs about 100 s) | Three 100% |

We think that most real players are nearer to the beginner. With the 200 and 180 seconds of the first plan, too many of the simulated ones helped all three.

The last fight, share won at the first try:

| Player | No village | One | Two | Three |
|---|---|---|---|---|
| Beginner, hidden | 32% | 50% | 53% | 77% |
| Beginner, told | 25% | 37% | 43% | 58% |
| Careful, hidden | 67% | 75% | 82% | 98% |
| Careful, told | 45% | 68% | 83% | 85% |

Now every village helps. In the rough model from before the building, one man fewer did not always help, because only one man attacked at a time. Nobody needed more than seven tries.

A patient player can bring the girl home without being seen, but it takes him most of the afternoon.

### From Chapters 1 and 2

| Result | Here |
|---|---|
| `told` is not `feet` | 150 seconds instead of 170, one more man in scene 6, one panel, and what the captain says |
| Sena | One panel. He is not seen |
| Friends saved in Chapter 1 | One of them sits at the first fire in scene 7, and knows him at once. Nanda if he was saved. If nobody was saved, that place at the fire is empty |
| No result, or a damaged one | Everything as if the feet were sore and Sena came home, and Sumana and Vela were saved |

### Saved for later chapters

Under `pandukabhaya.chapter3`: `{ helped: ('tank' | 'forest' | 'rice')[] }`.

- **Chapter 4** starts with the men from the mountain. Uttara, Gutta and Bharana are among them if their villages were helped.
- **Chapter 6** uses them again, in the camp.
- **Chapter 7** remembers which villages he helped.

The chronicle names deaths in Chapters 4 and 6. How they are told, under the rule that nobody is shown being hurt, is decided in section 8 for Chapter 4. For Chapter 6 it is still open.

The epilogue has three parts: who came with him from the villages (eight ways), what became of the others (eight ways), and that the princes now know his name.

### How a third chapter fits into the code

Two parts of the rules are used by more than one chapter from now on, so they get a home of their own.

```
src/sim/
  watch.ts      New, from herdsmen/men.ts: who hears, sees and smells whom. Where the men walk stays with each chapter
  fight.ts      New: strikes, guards, arrows, courage, footing, friends. Chapters 4 and 6 will use it
  teacher/      Chapter 3: its rules, its place, and its three villages
```

A chapter sees a fight only through this:

```ts
/** Plain data, so that it can be saved. It carries its own random numbers, so that a test can repeat it. */
interface Fight { men: Fighter[]; friends: Fighter[]; footing: number; /* ... */ }

/** One moment of it. Returns what has just happened, for the lines, the sounds and the pictures. */
function stepFight(fight: Fight, aba: Player, input: Input, dt: number): FightMoment[]
```

The chapter decides who is there, where they stand and what follows. The fight knows nothing about villages, scenes or time.

| Today | Change |
|---|---|
| `herdsmen/men.ts` asks its own place where tall grass is | `World` offers `inTallGrass`, and `watch.ts` is handed a world |
| `Input` knows one press of Act | Also whether it is held, and which way the camera looks |
| `Hud` has breath, a clock and "seen" | Also footing, how far the bow is drawn, and what the two buttons do now. The text after being caught comes from the chapter |
| `Shot` has an eye height and a distance | Also a step to the side, for aiming over his shoulder |
| `Person` can hold a spear | Also poses for guard, strike, lifting a weapon, drawing a bow, being knocked back, and dropping a weapon |
| `looks.ts` has a child and a youth of twelve | Also Aba and the friends at sixteen |

### Build steps

Each step is finished when its checks pass. Every step is a separate commit. As before, building does not wait for the open play tests of Chapters 1 and 2.

**Step 1. Room for fights**
- [x] `watch.ts` is taken out of Chapter 2. All tests still pass; only names and imports in them may change
- [x] Chapter 2 looks and plays the same in a real browser, with no errors in the console (the old and the new build got the same recorded inputs, in both chapters: every compared state and picture is identical)
- [x] `Input`, `Hud` and `Shot` have their new parts, and Chapters 1 and 2 do not use them

**Step 2. Rules (`sim/fight.ts`, `sim/teacher/`)**
- [x] Fights: a test for every row in the tables above
- [x] A test proves that only striking loses against two men, and that guarding and answering wins
- [x] A test proves that doing nothing in a fight gets him knocked down, and that nobody is ever stuck
- [x] The place, the three villages in any order, the sun, the road, and all eight scenes
- [x] A test plays the whole chapter and helps all three villages, in both lengths of the day
- [x] A test plays it and helps nobody, and the chapter still goes on to its end
- [x] A test does the tank and the forest without a fight
- [x] A test proves that being knocked down costs 25 seconds in scene 5, and starts scene 6 again without changing which villages were helped
- [x] A test proves that each helped village takes one man out of the last fight, and simulated players win more often with every village
- [x] A test starts without results from Chapters 1 and 2, and with damaged ones
- [x] The tables of the rough model are measured again in the real place, and the numbers are set so that a careful player helps two villages
- [x] The chapter plays the same at 30 and 144 frames per second

**Step 3. World (`view/teacher/`)**
- [x] The yard, the road, three villages that look different from far away, the tank, dry fields, forest, and the foot of the mountain
- [x] Water runs into the dry fields when the stones are out
- [x] The sun really sinks during scene 5. Then dusk with torches, and night with fires

**Step 4. People**
- [x] Aba at sixteen, Pandula, Canda, Uttara, Gutta, Chuti, Bharana, and the men with swords and spears
- [x] Every blow can be seen coming. It is clear at a glance who attacks next, who is open, and who has given up
- [x] Nobody is ever shown being hurt

**Step 5. Story on screen (`ui/`, `text/`)**
- [x] Opening panels in all versions, footing, the sun, the bow's ring, buttons that say what they do now, and all endings
- [x] Clicking to strike and dragging to look do not get in each other's way. The same for fingers (tried with real mouse and touch events in a browser)
- [x] Chapter 2 leads into Chapter 3
- [x] Every line in Sinhala and English

**Step 6. Sound, voice and saving**
- [x] Wood and iron, the bowstring, water in the fields, the horn at sunset, fires
- [x] Datta's tune is played to its last note. Nobody speaks from the first note until two seconds after the last. A test guards this (measured in a browser: all 24 notes in 12.2 seconds, and the voice begins 2.3 seconds later)
- [x] Every new Sinhala line is recorded
- [x] Continue from every checkpoint, and the result is saved

**Step 7. Play test**
- [x] The chapter is finished from start to end in a real browser, with no village, with two and with all three, with no errors in the console (a script pressed the keys and moved the mouse; 213, 290 and 221 seconds of play)
- [x] At least 50 frames per second on the same 2019 laptop, in the last fight and among the fires (measured: 60 in both, with seven men on their feet, at 2304 x 1440)
- [x] The first download stays under 1 MB, and Chapter 3's scenery is not part of it (measured: 524 KB, and 23 KB more when Chapter 3 is opened)
- [ ] Real people play it without help. Most of them help two villages. If not, change the length of the day first
- [ ] Ask them: did they understand when to guard? Did they feel sorry for the village they left?
- [ ] Tried on a real phone. Aiming with the thumb on the button must work there
- [ ] A native speaker approves the Sinhala

## 8. Chapter 4: The Golden Leaves

Aba is twenty. He has a name, and men who follow it. Here he learns to lead them, and he wins his first battles. The people he beats are the brothers of somebody he has given his word to. We expect a first play to take 12 to 15 minutes, opening panels included.

What is chronicle and what is invented is in [STORY.md](STORY.md).

**Agreed on 2027-01-01.** The boxes below show what is built.

### Decisions

The first four were settled on 2027-01-01, before writing. The rest follow from them. Change them here first, then in the code.

| Question | Answer |
|---|---|
| What happens to Pali's five brothers? | The player can save some of them. A brother gives up only to Aba. Canda goes after them too, and a brother whom Canda reaches first is lost. This is never shown |
| How does the player lead? | With one new button and two orders: "Follow me" and "Stay here". The men fight by themselves |
| When does Pali decide to come with him? | Before the battles, by herself. She asks for one promise: spare my father and my brothers |
| What does leading badly cost? | Men who lose their courage run away, and do not come back. They are missing against the brothers, and in later chapters |
| Does he have to promise? | No. He can say "I promise" or "I will try". Her last words depend on what he said and on what he did |
| Why does Canda do it? | He is not cruel. "To me they will not give up. They are princes, and I am a stranger. To you they might: you are their cousin." He will not leave a man with a drawn sword behind Aba's back |
| Can a battle be lost? | No. It can only be won badly: with fewer men, and with fewer brothers |
| How many people are in a battle? | Never more than 32 are drawn at once. The rest of the army is at the camp and on the horizon |

### Scenes

| # | Scene | What the player does | Ends when |
|---|---|---|---|
| 1 | **The hungry years** | Watches painted panels: who came with him from Mount Kasa, four years of moving from mountain to mountain, and now no food. Behind the next hill is a harvest. It belongs to his uncle Girikandasiva | Panels finish or are skipped |
| 2 | **The wagon** | Walks down to the road, where a wagon brings food to the reapers. They are afraid. One young woman is not. She asks who he is. The player presses Act to say his name, and she says hers: Pali, the daughter of a man who hunts him. He asks her for food | She steps down from the wagon |
| 3 | **The leaves** | Picks up fallen banyan leaves, brings them to Pali, and carries the food to four groups of his men. When all have begun to eat, the leaves turn to gold, one after the other. Then she tells him that she will come with him, and asks for the promise | He has answered |
| 4 | **The father's soldiers** | Learns the two orders while the first band attacks. Then two more bands come together | The soldiers have run |
| 5 | **Five flags** | A quiet evening at the camp. Pali draws her brothers' flags in the sand and says one thing about each. Canda says what he will do tomorrow. At an empty place by the fire lies a golden leaf | He lies down to sleep |
| 6 | **The red field** | The brothers have come, each with his own flag and men. Aba has to reach them before Canda does | All five have given up or are lost |
| 7 | **The father** | Girikandasiva comes alone to the field. Aba picks up each flag that lies on the ground, and brings it to him | The father has gone home with the sons who are left |
| 8 | **The river** | Walks down to the boats. Pali is there, with one leaf in her hand | He has stepped into the boat |
| 9 | **Epilogue** | Sees who lives, which men are still there, and what Pali says | Chapter ends |

**Scene 2.** His men could simply take the food. He asks for it, and that is why she listens.

**Scene 3.** The light is low, and Bharana or one of the men says: "It is only the sun." Canda says nothing. He knows what his father told Aba. Nobody speaks while the leaves turn. The group where he stands comes first, so that it begins at his feet. Then it goes on from group to group, and at last up the slopes where the rest of the twelve hundred sit. If the player leaves the camera alone, it slowly looks along. The food in the bowl does not get less.

**Scene 5** teaches the flags that the player needs in scene 6, and it makes them people. Each brother has a picture that fits his name:

| Brother | Flag | What Pali says about him |
|---|---|---|
| **Gaja**, the eldest | A white elephant on red | "He carried all of us on his shoulders." |
| **Ravi** | A sun on dark blue | "He is angry quickly, and sorry just as quickly." |
| **Megha** | A grey cloud on cream | "He says little. You will not hear him coming." |
| **Mayura** | A peacock feather on green | "He thinks that everybody is looking at him." |
| **Hansa**, the youngest | A white goose on ochre | "He sings when he thinks that nobody can hear him." |

All five are grown men. Pali is nineteen, the youngest of the six.

**Scene 7.** If all five live, no flag lies on the ground. Then Aba gives the father his eldest son's sword back.

**Scene 8.** She always comes with him, because she chose it. What is different is how. The leaf in her hand is gold if all five live, and half gold if some do. If none does, it is an ordinary dry leaf, and she lets it fall into the water.

### Rules

The numbers were set in Step 2 with simulated players in the real place. What they showed stands below.

**A battle is the sword lesson again, with many men.** The player already knows its rhythm: guard, then answer.

| One man, in Chapter 3 | A band, here |
|---|---|
| He lifts his weapon, with a mark over his head | The band gathers, shouts and lifts its flag, for 2.5 s. Then it runs at them |
| Guard stops the blow | Men who **stay** hold the line, and the run breaks on it. None of them loses courage |
| Then he is open for 1.1 s | Then the band is out of breath for 6 s |
| A strike on an open man takes his courage | Men who **follow** Aba into a band that is out of breath throw it back, and each man of it loses 1 courage. So a band has to be held and thrown back twice |
| A man who is ready turns the strike aside | Men who follow him into a band that is ready lose courage themselves: one of them for each man of the band |
| A guard stops only what comes from the front | So does the line. From the side, or while they walk, his men do not hold. Then the run goes through them, and up to two thirds of them lose 1 courage |

**His men.** Six, and two more for every village that he helped in Chapter 3, so 6 to 12. Uttara, Gutta and Bharana are among these, and they never run away. For the battle against the brothers he always has at least six: Canda sends new ones. The new ones did not eat from the golden leaves, and do not count in the result.

**Courage.** One of his men has 2, like a man of the other side. It comes back after 10 quiet seconds, 1 at a time. Without any, he runs away for good.

**The two orders.**

| Order | What the men do |
|---|---|
| **Follow me** | They come behind him, as fast as he runs, up to 5.5 m/s |
| **Stay here** | They form a line where he stands, facing where he looks, in two rows if they are more than six. They need 1.5 s for it. While nobody runs at them, the line turns slowly by itself towards the nearest band |

**Wet fields.** Nobody runs in them. A line that stands on a bank between two wet fields has no side that can be attacked.

**Many men are stronger than few.** When he leads more than six men into a band that is out of breath, some of its men run at once and do not wait for the second time: two of them for every three men more than six. This is why it helps to have been in the villages.

**Man against man.** When nobody has an advantage, two men keep each other busy. After 12 s one of them loses 1 courage: the one with fewer friends close by. "Stay here" ends this too: the band sees a line growing, and steps back from it.

**Aba himself** fights exactly as in Chapter 3, with sword, guard and bow. Anybody who is not kept busy can attack him. Nobody takes a leader or a brother off his hands.

**The father's soldiers.** Three bands of a leader and 3 men. Canda explains the orders, and then goes to guard the camp. The first band waits until the player has given the order to stay, but not longer than 40 s. It comes again until he has led his men into it once, but the lesson never takes longer than about two minutes. The other two come together. If they are still there after 90 s, Canda comes back with more men, and the soldiers run.

**The brothers.** Each comes with 4 men, and keeps his own piece of the field: he goes no further than 12 m from it. Three brothers are there at the start. The fourth comes after 20 s and the fifth after 40 s, but there are never more than three bands on the field, so the next one waits until there is room. Their order is a different one in every game.

**How a brother gives up.** When all of his own men have run, he stands there alone and does not run. Aba comes closer than 5 m and presses Act: "I am your cousin. Put down your sword." Aba can also beat him in a fight, but a brother has 8 courage, so this takes far too long to save many. Then he walks to Pali's wagon, and his flag is planted beside it. So the player always sees how many are safe.

**Canda.** He always goes to the brother who is furthest from Aba, because he wants to help. A sign over that flag shows whom he has chosen, and a bar shows how long it will take him: 20 s, from the moment he gets there. He fights only the brother himself. The brother's men fight on without him. Aba can still save that brother until the last second. Then Canda rests for 4 s and chooses the next one.

**How a loss is told.** Straw is burning round the field. When Canda reaches a brother, the smoke drifts over both. Iron rings on iron, and then it stops. The flag falls out of the smoke, and Canda comes out alone. Nobody is shown being hurt, and nobody lies on the ground.

**Knocked down.** His men carry him back to the edge of the field. That takes 15 s, and the battle goes on meanwhile. Two of his men lose 1 courage.

**Talking.** Outside the battles people speak one after the other, and nothing goes on before they have finished: no prompt, no next flag, no next scene. The times are in `leaves/talk.ts`, and a test compares them with the recordings. In a battle nobody waits for a sentence.

**If the player does nothing,** Canda ends the battle alone, and no brother lives. So nobody is ever stuck. There is no scene that starts again. Checkpoints: the start of each scene from 2 to 8.

### What the simulated players showed

Measured on 2027-01-01 in the real place with the real rules, 24 battles against the brothers for each number. The players see late, miss things, and turn round before they give an order, as people do. Brothers saved on average, and how many of his men are still there in the middle case:

| Player | With 6 men | With 8 | With 10 | With 12 |
|---|---|---|---|---|
| Does nothing | 0 | 0 | 0 | 0 |
| Never gives an order | 2.4, no men left | 2.2, 2 | 2.3, 4 | 2.3, 6 |
| Only runs after Canda, no orders | 1.9, none | 2.3, 1 | 2.3, 2 | 2.4, 3 |
| Beginner | 2.6, 3 | 2.7, 6 | 3.6, 10 | 3.7, 12 |
| Careful | 3.3, 6 | 3.4, 8 | 3.8, 10 | 4.0, 12 |
| Near-perfect | 3.1, 6 | 3.7, 8 | 4.8, 10 | 4.8, 12 |

- This is what we aimed for: a beginner saves 2 or 3 and keeps half of his men or more, a careful player saves about 4, and a very good one often saves all five when he has helped two villages. With six men nearly nobody can do it: 1 battle in 72.
- Giving no orders, or only running after Canda, is a bad idea now. In the rough model it was better than what a beginner does.
- A battle lasts 65 to 115 s. The whole chapter took the near-perfect player about four and a half minutes, without the panels and without reading anything. People will need much longer.
- Against the father's soldiers a beginner keeps 3 of 6 men, 7 of 8, and 11 of 12. A careful player keeps nearly all of them. Somebody who never gives an order loses nearly everybody when he has six men, but he gets through.

**What had to change after the rough model.** In its place every band was one point, and that hid three things. Bands that go wherever they like all come together in the middle, so every brother now keeps his own ground. Men who were only kept busy counted as beaten, so a brother gave up far too early. A band that runs after the first time made the line useless after one good moment, so it has to be thrown back twice. Since this takes longer, the last two brothers come earlier, and Canda needs 20 s.

### Controls

One new button. Act and Down do what they do in Chapter 3.

| Action | Keyboard | Touch |
|---|---|---|
| Change the order | Q | A third button over the other two |

The button always says what it will do next: "Stay here!" or "Follow me!". It is there only in the two battles. The number of men stands beside it, and turns red for a moment when one of them runs away.

**The last page** tells three things: which brothers went home and which did not, how many of his men crossed the river with him, and what became of his word to Pali. That makes six endings for the word, and 32 for the brothers. The painting shows the same: the flags that go home, the men in their boat, and how far away from him Pali sits.

### The place

About 200 m long and 110 m wide. In metres, x to the east and z to the south. The layout may change as long as the tests in Step 2 pass.

| What | Where |
|---|---|
| Road, where he comes from | From (-95, 12) to the banyan tree |
| Banyan tree and wagon | Round (-58, 0). The camp of scene 5 is south of it. In scenes 6 and 7 the wagon stands at the west edge of the red field, at (7.5, 8), with the flags of those who are safe north of it |
| Harvested fields of scene 4 | Round (-15, 4), with banks between wet fields |
| The red field of scene 6 | Round (48, 0), 90 by 75 m: red earth, stubble, and burning straw at its edges |
| Where the brothers come from | All round the red field, at least 25 m from each other: north-east, east, south-east, north-west and south-west |
| The river, with boats | At x = 101 |
| Ginkanda | The hill behind it all, in the north |

It is a different land from Chapter 3: wide, open and golden, with hardly any trees. He cannot hide here any more.

### From earlier chapters

| Result | Here |
|---|---|
| Villages helped in Chapter 3 | Two men for each. Uttara, Gutta and Bharana stand beside him, and one of the opening panels shows them |
| No result, or a damaged one | As if he had helped the tank village and the rice village |

### Saved for later chapters

Under `pandukabhaya.chapter4`: `{ word: 'promise' | 'try', brothers: ('gaja' | 'ravi' | 'megha' | 'mayura' | 'hansa')[], men: number }`. `brothers` are those who live. `men` are those who ate from the golden leaves and are still there.

- **Chapter 5** begins with the silence or the peace between him and Pali.
- **Chapter 6**: in the chronicle Girikandasiva stays away from the last battle. Here we know why. The men who are still there stand in the camp.
- **Chapter 7**: Pali is the queen. What she says to him depends on this chapter.

How the deaths of Chapter 6 are told is still to be decided there.

What Pali says at the river:

| | "I promise" | "I will try" |
|---|---|---|
| **All five live** | "You kept your word. I did not know that a prince could." | "You said that you would try. You did more than most who promise." |
| **Some are lost** | She says the names of those who are lost. Then: "You promised." | She says their names. Then: "You did not lie to me. I will remember that too." |
| **All are lost** | Nothing. She sits at the other end of the boat | "Do not speak to me tonight." |

### How a fourth chapter fits into the code

```
src/sim/
  battle.ts     New: bands, orders, the line, the run, who keeps whom busy. Chapter 6 will use it
  fight-hud.ts  New: what the screen shows in a fight. Chapter 3 and Chapter 4 use it
  leaves/       Chapter 4: its rules, its place, the meal, the brothers and Canda
src/view/
  fire.ts         Moved out of Chapter 3: flames, camp fires, and hundreds of fires far away
  far-mountain.ts Moved out of Chapter 3: a mountain that can be seen from everywhere
  drift.ts        New: smoke and mist that the wind carries
  ranks.ts        New: Aba's men with their shields, as `battle.ts` moves them
  leaves/         Chapter 4: ground, plants, wagon, flags, golden leaves, camp, burning straw, boats and people
src/audio/
  battle.ts       New: orders, the shout before a run, many feet, and shields. Chapter 6 will use it
  leaves.ts       Chapter 4: the horns of the brothers, the gold, fire, and silence
tools/browser/  New: the scripts that play and measure the game in a real browser
```

A chapter sees a battle only through this:

```ts
/** Plain data, so that it can be saved. The fight in it is what happens round Aba himself. */
interface Battle { fight: Fight; order: 'follow' | 'stay'; own: OwnMan[]; bands: BattleBand[]; /* ... */ }

/** One moment of it. It steps the fight too, so a chapter calls either this or `stepFight`. */
function stepBattle(battle: Battle, aba: Player, input: Input, body: Body, world: World, dt: number): BattleMoment[]
```

The chapter decides which bands come, when and from where, and what a flag means. The battle knows nothing about brothers, Canda's choice or promises.

| Today | Change |
|---|---|
| `Input` has moving, Act and Down | Also a press of the order button |
| `Hud` has footing, a clock and a count | Also the order, and how many men there are. Canda's bar is the clock that exists, and the brothers are the count |
| `Friend` in `fight.ts` cannot be beaten | Stays so for Canda. Aba's men are new, in `battle.ts`, because they have courage |
| The grown body is in `teacher/rules.ts` | Moves to `player.ts`, so that both chapters may use it |
| `Cast` draws every person alone | The same for 32 people, if it is fast enough. Step 1 measures it first |
| `looks.ts` has Aba at sixteen | Also at twenty, and Pali |
| `gear.ts` has swords, spears and bows | Also shields for a line, and five flags |
| The browser scripts were thrown away after each chapter | They get a home in `tools/browser/`. They use the Chrome on the computer, and add no dependency |

### Build steps

Each step is finished when its checks pass. Every step is a separate commit.

**Step 0. Before building**
- [ ] Somebody has tried the fights of Chapter 3 on a real phone. The battles are built on them

**Step 1. Room for battles**
- [x] Thirty-two people fight on a field in a real browser, with at least 50 frames per second on the same 2019 laptop (measured at 2304 x 1440, in the landscape of Chapter 3: 60 with 32 people, and still 60 with 64). So people are drawn as before
- [x] `Input` and `Hud` have their new parts, and Chapters 1 to 3 do not use them
- [x] The browser scripts are in `tools/browser/`, with a short explanation
- [x] Chapters 1 to 3 look and play the same as before (old and new build, same recorded inputs: 2,216 states and 75 pictures, all identical)

**Step 2. Rules (`sim/battle.ts`, `sim/leaves/`)**
- [x] Battles: a test for every row in the tables above
- [x] A test proves that holding and then leading wins, and that only leading loses his men
- [x] A test proves that a player who does nothing still gets to the end, and that nobody is ever stuck
- [x] The place, the meal, both battles, the five flags, the father and the river
- [x] A test plays the whole chapter and saves all five. Another one saves nobody
- [x] A test proves that a brother gives up only to Aba, and that he can be saved until Canda's last second
- [x] A test proves that every village helped in Chapter 3 brings two more men, and that simulated players do better with them
- [x] The table of the rough model is measured again in the real place, and the numbers are set to what we aim for (480 battles, see the table above)
- [x] A test starts without a result from Chapter 3, and with a damaged one
- [x] The chapter plays the same at 30 and 144 frames per second

**Step 3. World (`view/leaves/`)**
- [x] The road, the banyan tree, the wagon, ripe and cut fields, banks and wet fields, the red field, burning straw, and the river with boats
- [x] Leaves that turn to gold one after the other, and light up the faces of those who eat
- [x] Afternoon, evening with fires, a red morning, and mist over the river. Chapters 1 to 3 look the same as before, although their fires, their grass and their mountain now share code with this one (2,216 states and 75 pictures compared, 0 different)

**Step 4. People**
- [x] Aba at twenty, Pali, Girikandasiva, the five brothers, reapers, his men and the soldiers
- [x] No leg comes through a skirt in a wide stance. Chapter 3 had this fault too, and on light cloth it looked like a wound. Under a long cloth the leg now has the colour of the cloth
- [x] It is clear at a glance who belongs to whom, which band is about to run, which is out of breath, and whom Canda has chosen (looked at in pictures, with the signs of step 5: a red mark over a band that gathers, golden petals over one that is out of breath, a red sign over the brother whom Canda has chosen). The flags can be told apart by their pictures too, not only by colour. Whether people see it is asked in step 7
- [x] Nobody is ever shown being hurt

**Step 5. Story on screen (`ui/`, `text/`)**
- [x] Opening panels, the order button, the number of men, Canda's bar, the two answers, and all endings
- [x] Three thumb buttons fit on a small phone, and do not get in each other's way (real touch events in a browser, at 844 x 390, 667 x 320 and 360 x 640: one thumb walks, and the other one taps, holds and slides)
- [x] Chapter 3 leads into Chapter 4
- [x] Every line in Sinhala and English

**Step 6. Sound, voice and saving**
- [x] The shout before a run, many feet, shields, one clear sound for each order, straw that burns, and the silence when iron stops (a test guards that every moment has its sound, and that nothing at all is heard for 2.8 seconds after a brother is lost)
- [x] Nobody speaks while the leaves turn to gold (a test guards these 13 seconds)
- [x] Every new Sinhala line is recorded
- [x] Continue from every checkpoint, and the result is saved

**Step 7. Play test**
- [x] The chapter is finished from start to end in a real browser, with no brother, with some and with all five saved, with no errors in the console (a script pressed the keys and moved the mouse, with the sound on; 579, 313 and 288 seconds of play. With no brother saved, the player did nothing at all in the battles)
- [x] At least 50 frames per second on the same laptop, in the battle against the brothers (measured: 60 with twelve men and all five bands on the field, and 60 at the wagon, while the leaves turn and in the camp, at 2304 x 1440)
- [x] The first download stays under 1 MB, and Chapter 4's scenery is not part of it (measured: 560 KB, and 31 KB more when Chapter 4 is opened)
- [ ] Real people play it without help. Most of them save two to four brothers. If not, change when the fourth and the fifth one come first
- [ ] Ask them: did they understand when to stay and when to follow? Did they know why Canda did it? Which brother do they remember?
- [ ] Tried on a real phone, with three buttons
- [ ] A native speaker approves the Sinhala

## 9. Later chapters

Each one gets its own section here, in the same detail, before any code is written.

| Chapter | Main skill | New systems | Decision the ending remembers |
|---|---|---|---|
| 1. The Pond | Swimming, hiding | Breath, being seen | Which friends you warn |
| 2. The Herdsmen | Tracking, stealth on land | Tall grass, noise, dogs | What you tell Sena |
| 3. The Teacher | Sword, bow, recruiting | Combat, followers | Which villages you help |
| 4. The Golden Leaves | Leading men | Battles of small groups, two orders | Which of Pali's brothers you save, and what you promise her |
| 5. The White Mare | Riding | Horse, chase | The bargain with Cetiya |
| 6. Mount Arittha | Planning | Camp building, siege | Which uncles you spare |
| 7. The City | Ruling | Founding the city | The ending |

What Chapter 2 already promises for chapters 3, 6 and 7 is in section 6, under "Saved for later chapters".

## 10. Out of scope for now

Multiplayer, accounts, payments, a phone app, voice actors, and realistic graphics.

## 11. Risks

| Risk | What we do about it |
|---|---|
| Seven chapters is a lot of work | Chapter 1 must be fun alone before Chapter 2 is built. That is Chapter 2's Step 0 |
| Moving Chapter 1 into a shared shape breaks it | It is a step of its own, before any new rule, and the 19 tests must still pass |
| Fighting is hard to do well with thumbs on glass | Two buttons, slow and clear blows, and a lost fight costs time instead of ending the game. We try it on a real phone before Chapter 4 uses it again |
| Leading men and fighting at once is too much | Two orders, one button, and the rhythm that the sword lesson taught. The first band waits until the player has understood it, and no battle can be lost |
| Thirty people are too slow to draw | Measured in Chapter 4's first step: 60 frames a second with 64 people on a 2019 laptop. A phone has not been tried |
| Players do not understand that a brother gives up only to Aba | Canda says it the evening before, a sign and a bar show whom he goes after, and we ask the play testers |
| Many fights make Chapter 3 feel like another game | Every village also needs an old skill, and most fights can be avoided |
| Losing Sena feels like a trick | The signs are there to be seen, the game never says the path is safe, and we ask the play testers |
| Models made in code can look crude | Lean on colour, outline and light; replace single models later if needed |
| The Sinhala may sound unnatural | A native speaker reviews `src/text/` before release |
| The computer voice has little feeling, and one voice speaks for everybody | The subtitles always name who speaks. Recordings by real people can replace it one line at a time |
| Slow phones | Fewer trees, thinner tall grass and no shadows on small screens. The rules for grass stay the same |
