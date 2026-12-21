# Pulse family: security and privacy design notes

Last reviewed: 21 December 2026. Applies to Pulse Fitness, Pulse Rest, Pulse Money and this landing page.

## What we protect

- **Personal logs:** workouts, food, body weight (Fitness); sleep, mood and notes (Rest); income, bills and spends (Money). Health and financial data are sensitive.
- **Backups:** files the person downloads, which can end up in a downloads folder, cloud drive or chat.

There is no server, no account and no analytics. Data lives in the browser's `localStorage` on the person's phone.

## Threats considered

| Threat | Likelihood | Mitigation now | Gap |
|---|---|---|---|
| Script injection (a crafted backup or food name renders as HTML) | Low | All user text goes through `esc()` before HTML; a strict CSP (`script-src 'self'`) blocks inline and outside scripts, so injected markup cannot run code; no inline event handlers left (`fx.js` uses one delegated listener) | `style-src` still allows `'unsafe-inline'` (see below) |
| A compromised or malicious script on the shared origin reads every app's data | Low | Only these four repos publish to `nchain85-boop.github.io`; CSP blocks third-party scripts; no third-party scripts are used at all | Same-origin apps can read each other's storage by design (see "Shared origin") |
| Someone gets hold of a backup file | Medium | Backups can be locked with a passphrase (PBKDF2-SHA256, 310,000 rounds, random 16-byte salt, AES-GCM 256 with random 12-byte IV, all WebCrypto in the browser). The backup sheet says plainly that an unlocked file is readable | Locking is optional, to keep restore simple; a forgotten passphrase cannot be recovered |
| Someone with the unlocked phone opens the app | Medium | Out of scope for a web app; the phone's lock screen is the control | No app PIN (deferred; see the decision record) |
| Data loss (phone lost, browser clears storage) | Medium | `navigator.storage.persist()` request, backup reminders, family backup that restores all three apps, iPhone "Add to Home Screen" prompt (Safari can clear unused site data after 7 days) | No sync; needs a backend decision |
| Food searches reveal what someone eats | Low | Only sent when the person searches or scans; the app says so beside the search box and the privacy notice names Open Food Facts | None beyond OFF's own policy |

## Content Security Policy

Each app sets a CSP in a `<meta>` tag (GitHub Pages cannot set headers):

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;
font-src 'self'; connect-src 'self' [Fitness: https://world.openfoodfacts.org]; [Fitness: media-src blob: mediastream:;]
manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'none'; object-src 'none'
```

- `script-src 'self'` is the important part: no inline scripts, no `eval`, no outside scripts.
- `style-src 'unsafe-inline'` stays because the apps set many `style="..."` attributes (ring colours, progress widths) and `family.js` injects one `<style>` block. Removing it means moving every dynamic style into classes or CSS custom properties set from script; worth doing during the Fitness-on-kit work, not as a separate rewrite. Inline styles cannot run script, so the remaining risk is limited to CSS-based tricks.
- `frame-ancestors` and `report-uri` are ignored in `<meta>` CSP, so clickjacking protection would need real headers (not available on GitHub Pages).
- Every browser test fails on any CSP violation (the test helpers log `securitypolicyviolation` events as console errors), so a change that breaks under the policy is caught in CI. Offline use is covered: the service workers are same-origin and allowed by `worker-src 'self'`.

## Shared origin

All three apps are served from `https://nchain85-boop.github.io/`, in different paths. Browsers isolate storage by origin, not path, so:

- every app can read and write every other app's `localStorage` keys;
- they share one storage quota (about 5 MB);
- a bug or compromise in one app affects all three.

This is also what makes the family features work (the shared `pulse-family.v1` summary, cross-app insights, one backup for everything). Each app's service worker only touches caches with its own prefix.

**Options assessed (December 2026):**

1. **Keep the shared origin (current).** Lowest effort, keeps family features. Risk is acceptable while there are no third-party scripts and only the owner publishes to the origin.
2. **Separate origins** (custom subdomains such as `fitness.example.com`, or separate GitHub accounts). Proper isolation, but needs a domain (paid), DNS, and a new way to share the family summary (for example `postMessage` through a hidden iframe on a hub origin), and it moves existing users' data, which lives under the old origin and would need an export/import step. Recommended only together with a custom domain decision.
3. **Encrypt each app's storage with a key per app.** Does not help: any script on the origin can read the key as easily as the data, and it adds a way to lose data. Not recommended.

Decision needed from the owner only if a custom domain is bought; until then option 1 stands. See the decision record in the project for the sync, analytics and health-integration questions, which change this picture.

## Rules for contributors

- Never add a third-party script, font or analytics tag. Self-host everything.
- Never use `innerHTML` with unescaped user text; use `esc()`.
- No inline `<script>` or `on*=` handlers; the CSP will block them and the tests will fail.
- Anything that sends data off the phone needs a line in `privacy.html` and in the app beside the feature, before it ships.
