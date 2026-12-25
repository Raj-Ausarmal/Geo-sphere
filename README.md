# GeoSphere 2.1

A redesigned interactive geography game based on the original GeoSphere React + TypeScript + Three.js project.

## Run locally (Windows)
From the extracted project directory:
```powershell
npm.cmd install
npm.cmd run dev
```
Open the localhost URL printed by Vite. You can also use the original pnpm workflow: pnpm install, then pnpm dev. To check types and create a production bundle, run npm.cmd run build.

## Game modes
Country Locator, Capitals, Flags, Continents, Borders, Silhouettes, Speed Run (60 seconds), Survival (one wrong answer ends the round), Memory Match (name/flag pairs), and Distance (approximate geographic centre-to-centre distance). Standard expeditions have up to 10 questions. Difficulty varies the time, country pool and distractors; memory pair count also changes. Speed and survival end when their country pool is exhausted.

## Globe
- Natural Earth 1:10m geographic outlines from world-atlas.
- Up to 8192 × 4096 atlas texture on supported desktop GPUs; mobile uses up to 4096 × 2048.
- Fine 3D vector boundary lines, high-resolution sphere mesh, high-DPI antialiasing, and deeper zoom.
- Search focuses the globe on a selected country. Scroll or pinch to zoom, drag to rotate, and use the controls to reset or adjust zoom.
- This is a political atlas, not street-level imagery or satellite photography. Clarity depends on device GPU and display.

## Progress
Local XP, achievements, discovery collection, score, streak, accuracy, and post-expedition answer review. Your browser's local storage retains your explorer profile. No online leaderboard or account service is included.

## Data
Country metadata is curated for the quiz; geographic boundaries and neighbouring countries are derived from the bundled Natural Earth topology. Some transcontinental or disputed cases follow a simplified atlas convention. FlagCDN flags and REST Countries encyclopedia information require internet access; the basic curated country details remain available when the encyclopedia request fails.

## Verification
Run npm.cmd test (Node 22.13+; tests cover pure quiz functions with a small geographic fixture) and npm.cmd run build after installing dependencies. Original source was edited in a separate copy, not overwritten.

## 2.1 interaction changes
Clicking a country or submitting a guess preserves the camera. Search still focuses a result. The atlas uses green land and blue oceans. A gold fill marks the selected country in the explorer or the correct target in the quiz. A wrong guess appears in red. The target may be outside the current view. The renderer reuses the atlas and updates shader parameters on selection.
