# Drift District

[**Play in your browser**](https://drift-district.celestewu1980.chatgpt.site/) · [Astra Games](https://astra-games.ycombinator.com/g/drift-district-1as) · [Vehicle guide](docs/references.md)

Tune a Silvia in Minato Bay, take it up Akane Pass, then try to hold a tandem drift through the hairpins without touching the lead car.

![A red coupe sliding toward the entrance to Akane Pass](docs/images/akane-pass.jpg)

## First drive

Start in **Free roam** and hit **Drive**. Build speed in second gear, turn in, then tap the handbrake to break the rear tires loose. Steer into the slide and ease off the throttle if the car rotates too far. The Skidpad gives you room to practice.

Choose **Tandem** to follow an AI driver. Match the lead car’s angle and stay close through each transition. Watch the replay to see where the gap opened up. For a different challenge, try Solo drift, Drift battle, Gymkhana or Time trial. You can also explore in Practice or browse builds at a Car meet.

## Garage

![Purple Nissan Silvia S14 in the workshop with the hood and door open](docs/images/garage.jpg)

Start with the S13, S14 and S15. Earn points to unlock the rest of the 19-car roster, or enable **Sandbox** in the car selector to try them all. Compare power curves on the dyno, change wheels and bodywork, or add your own decals. Builds and records are saved in your browser.

## Controls

| Keys | Action |
| --- | --- |
| W / S | Accelerate / brake |
| A / D | Steer |
| Space / Left Shift | Handbrake / clutch |
| Q / E | Shift down / up |
| C / B | Change camera / look back |
| M / T | Map / telemetry |
| L / F | Headlights / interact at a meet |
| P / V | Photo mode / replay |
| R / Esc | Reset car / pause |

With a standard gamepad, steer with the left stick, use the triggers for throttle and brake, and press the bottom face button for the handbrake.

## Development

Use Node.js 24 and a modern browser with hardware acceleration. The game ships with its dependencies and all 57 vehicle meshes. No package installation or Blender setup is required to play.

```sh
node tools/build.mjs
node tools/serve.mjs
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Run the build again after editing files, then refresh the browser. To host the game, serve the contents of the generated `dist/` folder over HTTPS.

### Tests

```sh
node --test tests/*.test.mjs
node tests/mesh.mjs
```

### Inside the game

- [Driving physics](src/physics.js) and [powertrain](src/power.js) translate driver inputs and tuning choices into vehicle motion.
- [AI drivers](src/pilot.js), [competition rules](src/competition.js) and [scoring](src/scoring.js) run events across [eight courses](src/courses.js).
- [Vehicle geometry](art/sculpt.py) is generated with Blender 4.5. In a Python environment with the matching bpy module, run `python3 art/sculpt.py s14` to regenerate the S14 and its three detail levels. This overwrites the generated files for that car.
- [Vehicle data](tools/references.json) supplies the original specifications. Run `node tools/specs.mjs` after changing them.

## Credits

Built with Codex and Three.js. The bundled libraries and fonts retain their licenses.

- [Three.js · MIT](public/vendor/THREE-LICENSE.txt)
- [Barlow](public/fonts/barlow-license.txt) and [Barlow Condensed](public/fonts/barlow-condensed-license.txt) · SIL Open Font License
- [Vehicle specifications and references](docs/references.md)
