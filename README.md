# KIND Animal Sanctuary website (บ้านฮักใจดี)

A Thai and English website for KIND Animal Sanctuary in Chiang Dao. Its one job: turn visitors,
mostly arriving from Instagram on their phones, into donors. Background and decisions: `CLAUDE.md`.

- `/th/` and `/en/` are the two languages. Link Kind's Thai Instagram to `/th/` and the English
  Instagram (and Kris) to `/en/`. The bare address picks a language from the visitor's phone.
- Each live appeal has its own page, e.g. `/th/give/snake-net/`. Use it in the Instagram post or story.
- The site is static HTML, built with [Astro](https://astro.build). If a later build ever fails,
  the live site stays up.

## Run it

```
npm install
npm run dev      # local preview at http://localhost:4321/en/
npm run build    # makes the QR images, then the static site in dist/
```

## Where things live

| What | Where | Who changes it |
| --- | --- | --- |
| Text, photos, totals, gift tags, animals, appeals | `src/content/*.json` now, the Sanity admin at `/admin` next | Kind |
| Content shapes (what can be edited) | `src/content/types.ts` | Developer |
| Payment details (PromptPay, bank, PayPal, Wise) | `src/config/site.ts` | Developer only, on purpose |
| Donate-box amounts | `src/config/amounts.json` (appeal amounts are added automatically) | Developer |
| PromptPay QR images | made by `scripts/make-qr.mjs` into `public/qr/` before each build | Automatic |
| Buttons and payment instructions | `src/i18n/ui.ts` | Developer |
| Sections and pages | `src/components/`, `src/pages/` | Developer |

Payment details are kept out of the admin so that nobody editing content can change where donations go.

## Adding an appeal (until the admin is live)

Copy an entry in `src/content/appeals.json`, give it a new `id` (that becomes `/th/give/<id>/`),
set `status` to `live`, and fill in both languages. `kind` is `monthly`, `goal` or `items`.
A new `amount` gets its own QR image on the next build.

## Text markers

- `[[...]]` text still to confirm. Highlighted while `SITE.draft` is true.
- `<<...>>` keeps a phrase on one line (stops Thai names breaking in the middle).

## Draft mode

`SITE.draft = true` in `src/config/site.ts` shows the yellow draft bar, highlights `[[...]]` text and
hides the site from search engines. Set it to `false` at launch.

## Checks

```
python3 tests/verify_qr.py     # every QR decodes to Kind's PromptPay with the right amount
python3 tests/check_site.py    # screenshots + donate-flow tests (after npm run build)
```
