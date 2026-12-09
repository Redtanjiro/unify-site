# CLAUDE.md: Unify website handoff

*Updated 8 December 2026, after v17 (v16: the Dwija review, fewer sections, fewer pictures, more luxury; v17: Standard paragraph and photo removed, film-frame category cards, a re-picked gallery). Earlier: v12 followed Anuja's content doc, "Unify Website Content Merged – Anuja Shah.docx".*

> **About v12.** Home, How we work, the rituals, FAQs, footer, destinations and quiz now follow Anuja's content document, verbatim except for the brand fixes listed in the commit bodies (D1). Neel accepted every default in the v12 brief's §0 (D1–D10). Services copy is still the v11 version written from the company profile.

You're picking up the Unify website. The site is built end to end as a static prototype. Your job is to keep refining it from Neel's direction **without breaking what's already there**.

- Owner: Neel Parikh (designer). He sends a Figma board or reference image with short notes and iterates quickly. He notices motion quality: smooth, single gestures, no "pops".
- Repo: `https://github.com/Redtanjiro/unify-site`, branch `main`. Live preview: `https://redtanjiro.github.io/unify-site/` (GitHub Pages from `main`). Local folder on Neel's Mac: `~/Desktop/Media Mushroom/unify/unify-site/`.
- Stack: plain HTML, CSS and JS. No build step, no dependencies, no libraries unless Neel asks.

---

## 0. Read first

1. This file.
2. `index.html`, `assets/css/main.css`, `assets/js/main.js`, all of them.
3. Brand rules: `../Unify-Brand-Guidelines.pdf` (v1.0). Content: `../Unify — Company Profile 100 page template.pdf` and `../Unify 8 page brochure - brand fixed.pdf`. Open the PDFs to check wording, not to redesign.

**Run locally.** The monogram is loaded with `fetch()`, so `file://` won't work:
```bash
python3 -m http.server 8000   # → http://localhost:8000
```

---

## 1. What Unify is

**Unify · Events & Experiences** is a destination wedding company for couples abroad (starting with the US) who want to marry in India, backed by **25 years of Markcom**. It sells certainty: one accountable team, a planner in your time zone, itemised pricing in US dollars.

**Voice:** short, warm, certain. British spelling, prices in USD. Headlines in sentence case.
- **Never use:** dream wedding, magic/magical, bespoke, curated/curation, exclamation marks, hype, invented figures, unsigned partners.
- **Lines to use:** *Come home to say I do.* · *Destination weddings in India, planned for couples who live everywhere else.* · *One team in India. Every detail handled.* · *You bring the love story. We'll handle the distance.* · *Married in India. Planned from anywhere.* · *Sleep in New Jersey. Get married in Udaipur.*

**Logo:** Direction A, the U‑V monogram with a four-point spark. Direction B (U‑n‑Y arch) is dead; never use it. Marigold never sits on ivory or white.

---

## 2. Don't break these

### Opening invitation (`#intro`, `cam()`, `open()`, `arrive()` in `main.js`)
The envelope arrives on a sunlit table; the visitor opens it (click anywhere, Enter, Space, or after 9 s); the flap swings back with the wax seal still on it; **one camera move** follows the card out of the envelope until the card is the screen. 3.75 s.
- **The card is `.hero` itself**, scaled down into the envelope. There is no copy, no poster and no crossfade at the end. `.film` inside it carries the opposite scale, so the film only crops and never stretches.
- **`.intro` must not become a stacking context** (no transform, opacity, filter or z-index on it). `.hero` sits between its layers: table 96, envelope back 97, `.hero` 98, envelope front 99, controls 100 to 101.
- **Every moving part is a function of time**, sampled 60 times a second into one Web Animation per element, transform and opacity only. Don't drive the opening with `requestAnimationFrame`, and don't split it into "rise, then grow". Flap, lift and zoom overlap on purpose: no pauses, no pop.
- **The envelope is never transparent.** It leaves the frame; it doesn't fade.
- **The flap is two faces**, each with its own `perspective()` and `backface-visibility:hidden`. Never add `preserve-3d`: that is what made the old 3D flap slice through the card.
- The artwork in `assets/intro/` is baked (paper, lining, wax). `.env` is drawn at 900px and scaled.
- Reduced motion gets a 300 ms fade. **Skip** (also mid-opening), deep links and footer **Open the invitation again** (`resetIntro()`) must keep working.

### Hero film, pocket and card
- `.hero` is fixed full-screen and holds a **slideshow** of three `<video class="slide">` layers, one per destination category: `hero-royal` (Jal Mahal, Jaipur, at dusk), `hero-coast` (beach with thatched umbrellas; generic stock, Dwija said that's fine) and `hero-ghats` (green mountain ridges). Each is `assets/video/hero-NAME.mp4` (1920px, 6–6.5 Mbps, 6.5–8.7 MB), `hero-NAME-m.mp4` (1280px, ~1.8 Mbps, ≤760px screens) and `hero-NAME-poster.jpg`. Slide 1 is `#vidA` (`data-clip="hero-royal"`, src set in JS); it is the film the intro card hands off to, so it must stay first. Slides 2 and 3 carry `data-src` and load when they first show. Sources (`../videos.mp4`, `../Untitled design.mp4`) are never committed. There is no ffmpeg on Neel's Mac: the films were cut (v16; re-encoded sharper in v18) with a small AVFoundation (Swift) script, muted H.264, 30 fps, faststart.
- Crossfade is opacity only, 1.6 s, every 7 s (`showSlide()` / `runSlides()`); it pauses with the film once the pocket covers it, stops on inner pages, and never runs under reduced motion.
- The UNIFY / EVENTS & EXPERIENCES wordmark (`.hw`) drifts to the bottom corners over 3.6 s.
- `.sheet` is the ivory envelope pocket that scrolls up over the film, with the lower half of the wax seal (`.wax.sheet-seal`) on its top edge. `.sheet-head` carries the main line and the "Enquire now →" link. Dipesh's alternative tagline sits in an HTML comment there (D4: not in use).
- `.invite` is the white card that holds **all page content**. It rises faster than the pocket for the first screen (`--lift` in `onScroll()`).
- **All new sections go inside `.invite`, inside the right `.view`.**

### Routing (`route()`)
- Hash routes: `views = ['home','about','services','destinations','royal','coast','ghats','quiz','process','work','gallery','investment','enquire','faq','terms']`. Each page is `<div class="view" id="v-NAME">`. Inner pages add `body.inner` (no film, seal or sheet-head).
- `moved` redirects old links (`experiences → services`, `portfolio → work`).
- `anchors` maps section hashes to their page and scrolls to them: `#standard → services`, `#serve → about`, `#form → enquire`. `moved` sends old links on: `#experiences` and `#meaning` → Services, `#portfolio` → Our work. (`#quiz` is a page of its own.) The header/menu highlight the parent page on sub-pages (`navPage` in `route()`). Add to it when you link to a section on another page. `route()` calls `onScroll()` before measuring, so `--lift` is already 0.
- `route()` is called once at the **end** of `main.js`, after the panel and gallery code, because it calls `closePanel()` and `closeLb()`. Keep it last.

### Cache-busting
CSS and JS are linked as `main.css?v=19` and `main.js?v=19`. **Bump both on every push that changes either.**

---

## 3. Design system

Tokens in `:root` in `main.css`. Use them; add no new colours or fonts.

| Token | Value | Use |
|---|---|---|
| `--maroon` / `--head` | `#6E1F2A` | Headings, links, seal, maroon bands, the Enquire tab |
| `--marigold` | `#C99A4A` | Hairlines, sparks, small ornaments. Text only on maroon and at 18pt or larger |
| `--ivory` | `#FAF5EA` | Text on film and maroon |
| `--teal` | `#1F5F5B` | Form status notes |
| `--blush` | `#E8B9B0` | Labels on maroon |
| `--paper` / `--paper-in` | `#F4EDE2` / `#E9DFD0` | Envelope stock, menu, enquiry panel |
| `--bg` | `#FFFFFF` | The invitation card |
| `--fg` `--muted` `--line` | `#3A2226` `#7C6662` `#E4D8D0` | Body, secondary, hairlines. **Open:** should become the guideline neutrals Ink `#1E1E1E`, Body `#5E554D`, Label `#6B625A`, Hairline `#DCCFB8` |

- **Type:** Noto Serif Display for headings and big numbers (200, 300, 400), Noto Serif for body. No sans-serif. Small uppercase labels are `.label` (11px, 0.22em).
- **Look:** a printed invitation. Flat, square corners, hairline rules, wide margins, an eyebrow `.label` above every headline. No shadows except the opening, the pocket, card and quiz gate. No gradients except the dark fade on photos.
- **Actions** are `.link` (uppercase text + `→`, underline on hover), never filled buttons. The one exception is the floating Enquire tab (maroon ground, gold inset hairline), which Neel asked to be always visible. It sits on the right edge on desktop and bottom-right on phones.
- **Spark:** `.spark` is the logo's four-point star drawn with `clip-path`, used in place of icons.
- **Breakpoints:** 860px and 640px. The page must never scroll sideways at 375px.
- **Placeholders:** `.draft` (marigold) for any `[__]` text; `.plate` + `.tag` for missing photos.

---

## 4. Site map (what's on each page now)

**Photos (v15, trimmed in v16 and v17).** The three `.cats` cards (home and `#destinations`) are 4K stills from the hero films (Jal Mahal, beach, mountains), cropped 4:5. Real Markcom event photos fill the six `.who-strip` plates and the behind-the-scenes plate (About), both plates of each Our work case study, and the 13 gallery tiles (g04 removed in v18 at Neel's request). The gallery was re-picked from all 162 originals on 8 Dec for light and composition only: no stage shows, crowds, name signs, flare or clutter, and nothing repeated elsewhere on the site. Each is an `<img>` inside the `.plate` (which keeps its ratio) with `srcset` of `NAME-m.jpg` (800px) and `NAME.jpg` (1600px), `loading="lazy"`. Files live in `assets/img/` and `assets/gallery/`, made by `tools/prep_images.py` from the originals in `../drive-download-20261207T100922Z-1-001/` (never commit the originals). Re-run the script to redo a crop; each job is `(source, ratio, vertical focus[, horizontal focus, zoom])`. **These are event photos, not place photos: never put one under a destination place name.** Two crops are zoomed to keep client-name welcome signs out of frame (`cat-coast`, `g14`); keep any future pick free of names on signs.

### Home (`#v-home`), in the content doc's order
1. **Sheet-head:** "Come home to say I do." + subline + "Enquire now →".
2. **Our story** (`.about-home`, all centred, no images, no city names): label "Our story", h2 "All that's left is to come home, and celebrate." (an HTML comment flags it for Anuja), the doc's first two paragraphs (`.story-intro`); two hairline-topped blocks, **Your US team** and **Your India team** (`.story-teams`, side by side, one column ≤860px), reworded only from the doc's third paragraph; then "Two countries. One team." with its paragraph and "Enquire now →" (`.story-close`).
3. **Our philosophy:** Certainty, Grace, Craft, Heritage (`.values.two`), "About us →".
4. **A quarter century of celebrations** (`.stats.legacy`): 25 · 100+ · 50+ counting up. `<!-- confirm: 50+ or 63+ -->` sits by the awards figure (D6).
   (The home Unify Standard teaser and What we do were removed in v16 and v14. On Services, `#standard` keeps only "One team, from first call to final farewell." and the "In writing" checklist; its paragraph and photo were removed in v17.)
7. **Celebrate across India** (`.cats`): three category cards to `#royal`, `#coast`, `#ghats`; "See more →" fades in on hover and focus, always visible on touch. Then "A place of your own in mind?".
8. **Quiz teaser** (`.quiz-teaser`) → `#quiz`.
9. **Moments we've created** (`#homeGallery.strip.gal[data-gallery]`): all 13 tiles from `G` in a horizontal scroll strip with arrow buttons (`.strip-nav`) on desktop. Tiles still open the viewer.
10. **In their words**: five `[Testimonial]` / `[Name, city]` placeholders in the same strip.
11. **FAQs**: the first three, then "All questions →" `#faq`.
12. **CTA band** (shared): "Let's plan it together." / "Enquire now →".

### About (`#v-about`)
Page head, a six-plate photo strip (`.who-strip`), founder letter (full width, no portrait slot since v16), values (Certainty, Grace, Craft, Heritage), Markcom legacy stats, a short **Unify Standard** pointer (links to `#standard`), behind the scenes, client logos, pull quote, personas (`#serve`), worry → answer table.

### Services (`#v-services`)
- "Everything, handled." / six `.svc` blocks with **Includes** lists (v11 copy from the profile; "A wedding monogram and identity", "Caterer tastings, shared on video" and "Shot lists for every ceremony" still need Neel's OK).
- The guest journey, "Ceremonies, done right.", "Behind every function.", `#standard` ("One team, from first call to final farewell." with the five-part list, then the seven checklist items under "In writing", D7; the Unify Standard paragraph and photo were removed in v17), and the time-zone strip.

### Destinations (`#v-destinations`) and the three category pages
- `#destinations` is an overview: the three category cards, "A place of your own in mind?", and the quiz teaser. (The `[Partner hotel]` grid was removed in v14.)
- `#royal` Royal & Heritage (Udaipur, Jodhpur, Jaipur, Vadodara) · `#coast` Sand & Still Waters (Goa, Diu, Kerala) · `#ghats` Mountains & Sacred Ghats (The Himalayas, Mussoorie, Rishikesh, Banaras). Each: page head, then the places as one compact text list (`.dests`, 2 columns, 1 under 640px, hairline rules; each `.dest` is an h3 name, italic `.line` tagline and one line), then "Enquire now →". No photos on these pages (v16, Neel: brochure-short, no per-place photos).
- The enquiry form's destination checkboxes are the three categories, "A place of our own" and "Not sure yet".

### Quiz (`#quiz`)
Its own page. Six questions (guests, month, setting, feel, roots, remember); results and the email gate appear under the form. See §5.

### FAQs (`#faq`)
The doc's eight questions as `<details>`. "Can you plan celebrations beyond the wedding?" no longer links anywhere (Events & occasions was removed in v16). The Investment and Enquire FAQs stay where they are (D9).

### Gallery (`#v-gallery`)
13 photos in a masonry grid built from the `G` array in `main.js`, the same 13 as the home strip. No filters and no films (v16, Dwija: 10–15 of the best, a mix of venues, people and rituals). Neel may yet prefer to drop this page; ask before removing it.

### How we work (`#v-process`)
The doc's six stages, the twelve-month timeline, "Everything in one place.", the service standards row (kept; "Updates by message and video"), and a "Let's plan together." close.

### Our work, Investment, Enquire, Terms
Unchanged apart from v12's global rules: no WhatsApp anywhere, no "US or Indian hours" (D5: "at a time that suits you"; the call-hours radios are gone), Enquire's next steps match How we work 01–03. All prices, percentages, names, venues and policies are `[__]`.

### Footer
The client's line under the lockup ("…extraordinary experiences together…", left as written; flagged to Neel), Explore (with FAQs), Contact (Email, Phone, Website placeholders), Invitation (replay, Terms), "A Markcom company".

### Global overlays (after `</main>`)
- `#menu`: full-screen menu listing every page (Gallery and FAQs included).
- `#enqFab` + `#enqScrim` + `#enqPanel`: floating Enquire tab and side panel with a short discovery-call form (`#enqQuick`).
- `#lb`: fullscreen gallery viewer.

---

## 5. How the JS pieces work (`main.js`, in order)

| Piece | What to know |
|---|---|
| Monogram loader | Fetches `unify-monogram.svg`, recolours fills to `currentColor`, injects it into every `.mono`. |
| Intro | See §2. Don't touch without reading those rules. |
| Hero slideshow | `slides` = every `#hero .slide`. `showSlide(i)` crossfades and lazy-loads a video slide's `data-src`; `runSlides(on)` starts/stops the 7 s timer; `heroPlay(on)` is what `onScroll()` calls. `resetIntro()` returns to slide 1. |
| `onScroll()` | Header solid state, `--lift`, pauses the film and the slideshow once it's covered, and shows `#enqFab` (`.on`) once you're past 55% of the hero, on every page except Enquire. |
| `route()` / menu | See §2. The menu, panel and viewer all use `body.menu-open` (via `lock()`) to lock scroll and hide the Enquire tab. `trap()` is the shared focus trap; one `keydown` listener handles Esc, Tab and the viewer's arrows for whichever overlay is open. |
| Panel | `openPanel()` / `closePanel()`, focus trap, Esc, scrim click. `#enqQuick` validates names and email only. |
| Gallery data | `G = [[ratio, caption, src, alt], …]` with ratio `wide`/`tall`/`sq`. `src` is the path **without extension**: the tile loads `src-m.jpg` / `src.jpg` via `srcset` and sets `data-src="src.jpg"` and `data-alt` for the viewer. `G.map(tileHTML)` fills both `#homeGallery` and `#galleryGrid`, so order is display order. |
| Viewer | Any `.tile` inside `[data-gallery]` opens it (one delegated click listener) and shows the 1600px file. Arrows, swipe, Esc, focus trap, focus returns to the tile. Images only. |
| Strips | `.strip` is a horizontal `scroll-snap` row (home gallery, testimonials). A `.strip-nav` in the same section scrolls it by 80% of its width. Hidden on phones, where swipe does the job. |
| Counters | `IntersectionObserver` (threshold 0.6), 1.8 s ease-out. Reduced motion shows the final number. |
| **Quiz** | `DEST` holds the eleven places (line, best season, months). Scoring tables sit next to it so they're easy to tune with Neel: `SETTING` and `FEEL` (0–3), `ROOTS` (2, or 2 for everyone when "It doesn't matter"), `REMEMBER` (2), scale (+1 for small places at up to 250 guests and −1 above; +1 for palace cities at 250+), season (+2 in, −2 out). A homecoming also adds up to 2 where the roots match. `rankQuiz()` shows it as a % of 13 with an **8% floor**; anything under 25% reads "A distant match" instead of a number. **In-season places always rank first** (sorted by season, then score); out-of-season ones follow, still ordered by score. Tags: "Your closest match" and "Best enjoyed in another season". The rest are blurred behind `.gate` until an email is entered (`unlock()`). The gate is a `<div>`, **not a `<form>`**: it sits inside `#quizForm` and nested forms are dropped by the parser. "Begin your enquiry →" ticks the **categories of the results as shown** (the top three once unlocked, else the top match), fills the guest count and the email. Before the email, `#quizPromise` ("Your planner will follow…") sits under the locked list; once unlocked it hides and the gate's thank-you takes its place. No budget band any more. |
| Forms | None of the three forms sends anything; each shows a "prototype doesn't send" note. |

---

## 6. Never invent. Still open on content.

**`[__]` means the client hasn't supplied it. Leave it visible with `.draft`. Never fill gaps with plausible numbers, names, venues, prices, logos, testimonials or partners.**

Open now:
1. **100+ celebrations and 50+ awards** are unverified, and Dipesh says 63+ awards (D6). Confirm with Markcom. (About still shows `[__]` for events delivered, cities and guests.)
2. **Scope beyond weddings.** Services include Celebrations and Live & entertainment, and the FAQ mentions anniversaries, birthdays and reunions.
3. **Meaning behind the moment** was removed in full at Neel's call (8 Dec). The ritual copy is in git history (`c4a1a87`) if it comes back.
4. **Services copy** is still the v11 profile version.
5. **The FAQ "Where might we celebrate?"** answer names regions (Rajasthan, Gujarat, "the South") that don't map one-to-one to the eleven places. Left as written, per the brief.
6. **Still to come:** Two items from the 8 Dec review were skipped until Neel explains them: replacing an element "with Hyra", and "remove the writing parts". Also open: venue names, prices, team, testimonials, client and hotel logos, contact details, the founder's name.

---

## 7. Backlog (technical)

- **Logo SVGs are traced, not masters.** Swap in the master vectors with the same names: `assets/logo/unify-monogram.svg`, `unify-monogram-ivory.svg`, `unify-lockup.svg`. Horizontal lockups exist in `../logo-horizontal/` if the header moves to one.
- **Neutrals:** move `--fg`, `--muted`, `--line` to the guideline values (§3), and check contrast after.
- **Forms need a backend:** the enquiry form, the quick panel and the quiz email gate. Options: Formspree, Netlify Forms, or the client's CRM.
- **Hosting and domain** aren't set. GitHub Pages is a preview only.
- **Masonry columns** can end unevenly (CSS columns). Fine for now. If Neel minds, switch to a JS-balanced or fixed-row grid.
- **More gallery photos:** prepare them with `tools/prep_images.py` into `assets/gallery/` (≤ 300 KB at 1600px, ≤ 120 KB at 800px) and add a `G` row. Keep it to about 15.

---

## 8. Working rules and checks

- One section at a time. After each change, check:
  - 1440px and 375px (no sideways scroll: `document.documentElement.scrollWidth` equals the viewport width)
  - reduced motion
  - a full invitation replay from the footer
  - no console errors
  - keyboard: Tab through the menu, panel and viewer, then Esc out of each
- Real headings in order, labelled fields, visible focus, alt text on real images, `<details>` for FAQs.
- Run new copy past the avoid list in §1.
- Commits: `feat: …` / `fix: …` with a bullet body. Bump `?v=`. **Push to `origin main` only when Neel asks.**
- For checks: skip the intro with `#skip`, then change pages with `location.hash = 'NAME'` (a `goto` to a new hash doesn't reload, so `#skip` won't be there again). In Claude's hidden browser pane, `requestAnimationFrame` and transitions may not run, so don't rely on them for layout, and give animations extra time.

## 9. Decisions waiting on Neel

1. 50+ or 63+ awards (D6).
2. The client's footer line uses "extraordinary"; kept as written.
3. The About h2 now reads "All that's left is to come home, and celebrate." instead of repeating "Come home to say I do." (confirm with Anuja).
4. Hyra and "the writing parts" from the 8 Dec review (§6).
5. Quiz scoring weights (§5).
6. The rebuilt Services copy and the three new Includes items (§4).
7. "Venues and destinations" vs his "Venue and Destination Curation".
8. Footer endorsement wording (currently "A Markcom company"), and whether the header should use the horizontal lockup.
9. Not code: ad-hoc weddings at one month's notice; reaching the form "from phone text, codes etc." (suggest a QR code and a short link once the domain exists).
