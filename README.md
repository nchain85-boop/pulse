# Pulse

Landing page and privacy notice for the Pulse family of free, private apps: **Pulse Fitness** (workouts and meals), **Pulse Rest** (sleep and mood) and **Pulse Money** (spending and bills).

Live at https://nchain85-boop.github.io/pulse/ once GitHub Pages is on for this repo (Settings, Pages: deploy from `main`, root). Set the default branch to `main` too.

- `index.html` + `css/site.css` + `js/landing.js`: the page, no build step, no inline scripts (it runs under a strict Content Security Policy).
- `privacy.html`: the plain-English privacy notice every app links to. It has not had a legal review; get one before promoting the apps widely or adding any server.
- `img/`: Today screenshots of each app with sample data (WebP, 390×520 at 2×).
- `js/family.js`: **master copy** of the shared Pulse family module (v1.1.0). Each app ships an identical copy (`pulse-fitness/js/family.js`, `pulse-rest/js/kit/family.js`, `pulse-money/js/kit/family.js`) and its CI fails if the copy differs from this file on `main`. Change it here first, merge, then copy it into the apps. If any Pulse app is used on the phone, the landing page shows its headline and cross-app insights, read from `localStorage` on the phone only.
- `fonts/`: Outfit and Inter (SIL OFL, licences included). `icons/`: favicon and the 1200×630 share image (keep under 300 KB for WhatsApp).
- `docs/security.md`: threat model for the shared github.io origin, the CSP, and what was decided about separate origins.

## Tests

```
npm install
npm test          # family insights: 1,000-trial noise test, power test, Welch t-test, backup locking
npm run test:e2e  # landing + privacy: links, no outside requests, CSP, axe, no sideways scroll at 320-1600px
```

CI runs both on every pull request and push to `main` (`.github/workflows/test.yml`).
