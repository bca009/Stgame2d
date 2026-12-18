# Defiant: Final Command

A small auto-battler space shooter rendered in 3D with [Three.js](https://threejs.org/), with game logic running on [Phaser 3](https://phaser.io/). Engage the auto-pilot and the Defiant fights waves of enemy ships on its own. Between waves you choose an upgrade. You have three lives, and your high score is saved in the browser.

## Running it

Open `index.html` in a browser, or serve the folder from any static host, such as GitHub Pages or `python3 -m http.server`. There is no build step. Phaser and Three.js load from the jsDelivr CDN, so you need an internet connection. The browser must support WebGL.

## Code layout

The scripts are plain `<script>` files, loaded in order. Each file adds its part to a single `window.DF` namespace.

Phaser runs the simulation (movement, collisions, timers) on a hidden canvas. Each frame, `js/render3d.js` mirrors every live game object as a Three.js mesh, so gameplay code never touches the 3D view.

| File | Responsibility |
|---|---|
| `js/config.js` | Static data: enemy stats, weapons, upgrades, storage keys |
| `js/state.js` | `DF.state` (mutable game state) and `DF.world` (live Phaser objects) |
| `js/GameScene.js` | The Phaser scene: world setup, collisions, main loop |
| `js/player.js` | Autopilot, firing, damage, lives, game over |
| `js/enemies.js` | Enemy spawning, movement patterns, damage |
| `js/allies.js` | Delta Flyer and Task Force Omega escorts |
| `js/weapons.js` | Bolts, torpedoes and their area blasts, object pooling |
| `js/progression.js` | Wave-end upgrade choice and difficulty ramp |
| `js/hud.js` | All DOM overlay updates and button wiring |
| `js/audio.js` | Synthesized WebAudio sound effects and the mute setting |
| `js/render3d.js` | Three.js view: ship models, camera, lighting, starfield, explosions (`DF.effects`) |
| `js/textures.js` | Procedural 2D textures Phaser uses for hitbox sizes |
| `js/main.js` | Boots Phaser. Loaded last. |
