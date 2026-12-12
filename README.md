# Fugue

*An instrument for three movements*

[Play Fugue](https://brend.github.io/Fugue/)

Turn three dials, aim a particle and listen. Each particle it touches plays the same three movements from its own heading. When the last note fades, the paths remain as a vermilion drawing.

## Play

- Click, tap or scroll a dial to change its movement. A focused dial also responds to arrow keys.
- Drag from a particle. Rings show which particles the first path can reach. Release to launch or press Escape to cancel.
- Hold Space with the field focused to fast-forward. The generation counter tracks the deepest branch, starting at one. Runs have no time limit.
- Reset restores the starting field. Reseed generates a new one. Turning a dial after a run clears the drawing and restores the original field.

The game runs in your browser. The best score stays in local storage on that browser. There are no accounts or analytics in the game.

## Develop

Use Node.js 24 and npm. The lockfile includes [Orb](https://github.com/brend/orb), so a separate engine checkout is unnecessary.

```sh
npm ci
npm run dev
```

Run `npm test` for the simulation suite. Run `npm run build` to type-check, bundle and check asset paths for project hosting. Run `npm run preview` to serve the production build locally.

For balance experiments, `node tests/sample.mjs` samples 200 fields per program. It prints movement indices, launches with no contacts, duration percentiles (50, 75, 90) and longest run in seconds. Only the sampler caps runs at 90 seconds.

## Publish

Choose **GitHub Actions** under **Settings → Pages → Build and deployment**. The [workflow](.github/workflows/pages.yml) tests and builds pull requests. Successful pushes to main publish only `dist/`. You can also run the workflow manually on main to redeploy.

The site uses relative asset URLs, so the same build works at a domain root or a project subdirectory.
