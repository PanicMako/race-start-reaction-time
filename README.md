# Race to Reaction

Five red lights, one green. How quick are you off the line?

Pick an F1 car, a Le Mans car or a MotoGP bike. It does a burnout, rolls up to the grid and waits for the lights. Hold the revs, drop it into gear on green, and you get your reaction time to a thousandth of a second. Then you drive.

Want more than the start? Race seven others over 1, 2 or 3 laps of Spa-Francorchamps or the Circuit of the Americas. Both tracks are built from aerial photographs and laser-measured heights.

![An F1 car on the grid at night](public/share.jpg)

## How it works

1. Press **Start**. Skip the burnout with a click if you're in a hurry.
2. Hold **W** for revs. The five red lights start once the engine is up, and the wait after the fifth is random.
3. They turn green. Hit **Space** to drop it into gear.
4. Go too early, or guess, and you do it again. Let the revs fall and it crawls off the line.

| | Keyboard | Phone | Mouse only |
|---|---|---|---|
| Revs | Hold W | Hold Revs | Click |
| Into gear | Space | Tap Gear | Click again |
| Steer, in a full race | A and D | Hold left or right | |
| Brake, in a full race | S | Automatic | |

| Your time | Level |
|---|---|
| Under 0.200 s | F1 |
| Under 0.300 s | F2 |
| Under 0.400 s | F3 |
| Under 0.500 s | Amateur |

**Challenge a friend** makes a link with your time in it, like `/?beat=243&car=gp`.

## Run it

```bash
npm install
npm run dev
```

It's plain JavaScript with [three.js](https://threejs.org), [GSAP](https://gsap.com) and [Vite](https://vite.dev). Nothing is sent anywhere, and your best time stays in your browser.

| File | What it does |
|---|---|
| `src/main.js` | The page: picking a car, dragging, keys and the share link |
| `src/race.js` | The lights, the timing and the result |
| `src/launch.js` | The revs and the gear: keys, thumbs and the engine in neutral |
| `src/stage.js` | The 3D stage: cars, cameras, the burnout film and the drive |
| `src/showrooms.js` | The racetrack and the tunnel |
| `src/rider.js` | The MotoGP rider, bent into each riding pose |
| `src/cockpit.js` | The steering wheel and the dashboards |
| `src/smoke.js` | Tyre smoke |
| `src/grandprix/` | The full race: tracks, rivals, driving, the line-up film and the engine sound |

The first version, made with Next.js, is still on the [`main`](https://github.com/PanicMako/race-start-reaction-time/tree/main) branch.

## Credits

See [CREDITS.md](CREDITS.md). This is a fan project. It isn't connected to any team, rider, sponsor or championship.
