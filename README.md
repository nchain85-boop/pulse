# Pulse

Landing page for the Pulse family of free, private apps: **Pulse** (workouts and meals), **Pulse Rest** (sleep and mood) and **Pulse Money** (spending and bills).

Live at https://nchain85-boop.github.io/pulse/ (GitHub Pages, `main`, root).

- `index.html`: the whole page, no build step.
- `js/family.js`: copy of the shared Pulse family module (master in `pulse-money/js/kit/family.js`). If any Pulse app is used on the phone, the page shows its headline and cross-app insights, read from `localStorage` on the phone only.
- `fonts/`: Outfit and Inter (SIL OFL, licences included). `icons/`: favicon and the 1200×630 share image (keep under 300 KB for WhatsApp).
