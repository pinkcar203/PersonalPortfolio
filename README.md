# Prithika's portfolio

A small 3D city you can walk through, with the site's sections as stops along the avenue. Move the mouse and a lens shows the same streets off duty.

Live at https://pinkcar203.github.io/PersonalPortfolio/

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000/.

## Change it

| To change | Edit |
| --- | --- |
| Story, tools and links | `data/site.ts` |
| Projects and their pages | `data/projects.ts` |
| Colours and type | the tokens at the top of `app/globals.css` |
| Streets, stops and starting point | `lib/city/layout.ts` |
| Walking, collisions, camera distance | `lib/city/sim.ts` |
| Everything drawn in 3D | `lib/city/scene.ts` |
| Rep counter logic | `lib/reps.ts` |

## Test it

```bash
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e
```

Every push runs these. A push to `main` deploys to GitHub Pages only if they pass.

The structure of the 3D world (loop order, zones, chase camera) was informed by Bruno Simon's MIT-licensed [folio-2025](https://github.com/brunosimon/folio-2025). No code or assets were copied.
