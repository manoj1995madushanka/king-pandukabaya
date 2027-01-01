# Checks in a real browser

The tests in `tests/` play the rules without a browser. These scripts look at the built game in the Chrome of this computer: what is drawn, pressed and loaded. They add no dependency. Chrome runs without a window and with an empty profile of its own, so your own Chrome is not touched.

Build the game first: `npm run build`.

| Script | What it answers |
|---|---|
| `node tools/browser/play.mjs teacher` or `leaves` | Can Chapter 3 or 4 be finished with keys and mouse, without errors? It also takes pictures |
| `node tools/browser/hands.mjs` | Do a mouse, a keyboard and two thumbs do what they should, and nothing else? Also with the third button of Chapter 4, on three sizes of phone |
| `node tools/browser/speed.mjs` | How many frames a second are there in the heaviest scenes, and how much is downloaded? Run it alone |
| `node tools/browser/compare.mjs <old build> <new build>` | Does a change leave the finished chapters as they were? |

Each script explains its arguments at the top. Pictures go into `shots/`, which is not in the repository. A script ends with an error when something is wrong.

To compare with an older version, build that one into another folder:

```
git worktree add --detach ../old origin/main
ln -s "$PWD/node_modules" ../old/node_modules
(cd ../old && npx vite build --outDir ../old-build --emptyOutDir)
npm run build
node tools/browser/compare.mjs ../old-build dist
```

- `browser.mjs` starts Chrome and controls the page. All the others use it.
- `player.ts` lets the simulated players of `tests/` press real keys.
- `recordings.ts` is what `compare.mjs` plays.
- If Chrome is somewhere else, put its path into `CHROME`.
