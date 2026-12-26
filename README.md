# Prithika's portfolio

Prithika OS: a retro desktop you scroll through. Every section is a window you can drag, minimise or close, the chrome name reflects the mouse, and Recruiter mode strips it all back to a plain page.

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
| Window names, marquee, badges, boot lines | `data/desk.ts` |
| Colours, bevels, fonts, spacing, motion | top of `app/globals.css` |
| Pixel icons, drawn as text | `lib/icons.ts` |
| Chrome lettering | `lib/chrome.ts` |
| Rep counter logic | `lib/reps.ts` |

## Test it

```bash
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e
```

Every push runs these. A push to `main` deploys to GitHub Pages only if they pass.
