# KIND Animal Sanctuary website: context for Claude Code

## What this is

- A Thai and English website for KIND Animal Sanctuary (บ้านฮักใจดี) in Chiang Dao, Thailand, run by
  Marion (Khanitha Sommer) and Tin. Home to 170+ rescued animals: dogs, cats, pigs, horses, goats, geese,
  cows and water buffalo.
- One goal: turn visitors into donors. Most arrive from Instagram (Kind's English account
  @kindanimalsanctuary, the Thai account @kindanimalsanctuary.thai, and Kris's), on a phone, inside
  Instagram's in-app browser. Audience is Thai and Western.
- Akshit built it as a volunteer, as proof of work. Kind hasn't approved it yet; Kris is the go-between.
  Keep `SITE.draft = true` (draft bar, highlighted placeholders, noindex) until Marion approves.
- Kind is too busy to run a website. Small edits (text, photos, totals, a new appeal) happen in the admin.
  New sections and pages come to Akshit, who builds them with Claude Code.

## Stack

- Astro 7, static output. `npm run build` makes the QR images, then builds into `dist/`.
- Hosting: Cloudflare Pages from this repo. Build command `npm run build`, output `dist`. Node comes from
  `.node-version` (22.23.4; Astro 7 needs at least that).
- Admin: Sanity, project ID `tibu63tv`, dataset `production`, free plan. Studio to be embedded at `/admin`
  (not done yet, see Next).
- Domain: kindanimalsanctuary.com, registered at Cloudflare in someone else's account (ask Kris who holds
  the login). Point it at the Pages site. Don't transfer it.

## Rules

- Payment details (PromptPay 061-403-3216, SCB 174-2-150-947, PayPal, Wise) live only in
  `src/config/site.ts`. Never move them into the admin or content files: editing content must not be able
  to change where donations go. Kind publishes these numbers on Instagram.
- Every content text has both languages, `{ en, th }`. Thai is first-class, not a translation afterthought.
  Thai visitors see PromptPay first; English visitors see PayPal first.
- Text markers: `[[...]]` = still to confirm (highlighted in draft mode); `<<...>>` = keep on one line
  (stops Thai names breaking). Content goes through `rich()` (escaped); interface strings through `ui()`.
- PromptPay inside Instagram's browser: saving images fails, so the steps say "take a screenshot"
  (`html.is-inapp`). On a computer they say "scan with your phone" (`html.is-desk`).
- Public pages stay static and light: no client framework, one small script (`src/scripts/page.ts`).
- Copy style: plain, concrete, short sentences, no jargon. Same in Thai.
- Design: indigo `#1E2A5A` (Kind's logo, northern Thai indigo cloth), marigold `#F4A300` for every action,
  kraft-paper price tags with Sriracha for amounts (the one bold element), IBM Plex Sans Thai Looped for
  everything else. No eyebrow labels, no decorative numbering.

## Content model (`src/content/types.ts`), which becomes the Sanity schema

- `settings` (one document): urgent notice, contact, Instagram links, social links, foundation line.
- `home` (one document): hero, phone donate-bar text, appeals heading, gift tags, notes under the donate box,
  animal groups, story, other ways to help.
- `appeal` (many): one ask, the way Kind posts it on Instagram.
  - `kind`: `monthly` (counted in people), `goal` (money), `items` (things, counted in their own unit).
  - `status`: `live` | `done` | `hidden`. `order`: the first live appeal shows large on the homepage.
  - Fields: urgent, title, shortName, summary, story, photo, amount, unitPrice, progress
    `{current, target, unit, money, toConfirm}`, monthly `{how}`, items `{what, sendTo}`, match.
  - Each live appeal gets a homepage card and a page at `/th/give/<id>/` and `/en/give/<id>/`. That's the
    link for the Instagram post or story. The donate box on it starts on that appeal and amount.
- `scripts/make-qr.mjs` makes a PromptPay QR (amount filled in) for every amount the site uses: donate
  buttons, gift tags and appeals. It runs before every build.

## Current appeals (from Kind's Instagram, December 2026)

- `foster-parents`: พ่อแม่อุปถัมภ์, ฿390 a month for food and flea medicine. Target 200 people, fewer than
  10 today. Transfer by the 5th of each month, send the slip with your name to LINE @kindanimal.
- `snake-net`: a cobra nearly blinded one of the dogs; 600–700 m of small-mesh snake net still needed.
  Send net or money.
- `wheelchairs`: 7 dogs that can't use their back legs; ฿170,000 goal, about ฿24,000 per fitted chair.
  Akshit's project. The ×2 match (up to ฿85,000) is a proposal, not confirmed.
- `hay`, `vet`: hidden. They were estimates, not Kind's own asks.

## Next

1. Sanity admin at `/admin`:
   - Schema from `types.ts`, with `{ en, th }` fields side by side and labels in both languages.
     `settings` and `home` as single documents; appeals as a list ordered by `order`.
   - `@sanity/astro` + `@astrojs/react`, `studioBasePath: '/admin'`.
   - `src/content/index.ts` fetches from Sanity at build time and falls back to the JSON files when Sanity
     is empty or unreachable. Images through Sanity's CDN (`@sanity/image-url`), with sizes.
   - Seed script: create the documents from `src/content/*.json` with `createIfNotExists`. Needs a write
     token in the environment. Never commit it.
   - CORS origins with credentials: `http://localhost:4321`, the `*.pages.dev` address,
     `https://kindanimalsanctuary.com`.
   - Webhook: Sanity publish → Cloudflare Pages deploy hook, so edits go live by themselves.
   - Add new gift-tag or appeal amounts to the QR script's sources if the schema moves them out of JSON.
2. Pages still to build: Donate (every way to give and every appeal), The animals, Our story,
   Visit & volunteer. Add header navigation once they exist.
3. Photos: hero, one per appeal, Marion and Tin, the 6 animal groups, and `public/share.jpg` (1200×630)
   for link previews.
4. To confirm with Kind (everything in `[[...]]`): gift-tag costs, where each animal group came from,
   Tin's paragraph, Marion's quote, foster parent count, snake net price per metre, foundation registration.
5. Measurement: cookieless analytics with events on donate actions (copy number, PayPal, save QR).
   No cookie banner; it would cost donations.

## Checks

- `python3 tests/check_site.py` after `npm run build`: screenshots (tests/shots/) and donate-flow tests on
  phone and desktop, both languages, inside Instagram's browser, and on appeal pages.
  Needs `pip install playwright` and `playwright install chromium` (or `CHROME=/path/to/chrome`).
- `python3 tests/verify_qr.py`: decodes every QR with OpenCV and checks the PromptPay fields and CRC.
  Needs `pip install opencv-python`.
