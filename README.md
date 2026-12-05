# Unify — Events & Experiences · Website prototype

Unify is a destination wedding company for couples abroad, starting with the US, who want to marry in India, backed by 25 years of Markcom. This is a static, single-page prototype of its website, built from the company profile (`../Unify — Company Profile 100 page template.pdf`), the 8-page brochure (`../Unify 8 page brochure - brand fixed.pdf`) and Anuja's content document ("Unify Website Content Merged – Anuja Shah.docx", v12). See `CLAUDE.md` for the full brief. The visit opens with an Indian wedding invitation: the visitor breaks a wax seal, the envelope flap folds back, and the card is pulled out and up in one motion until it becomes a full-screen venue film. The rest of the site is the envelope pocket sliding up over the film, with the white invitation card rising inside it.

No build step and no dependencies: plain HTML, CSS and JavaScript.

---

## Logo files

The three logo SVGs in `assets/logo/` were traced from the Direction A slides in "Unify — Logo Directions.pdf". Replace them with the designer's master vectors when available, keeping these names:

| File | What it is | Used for |
|---|---|---|
| `assets/logo/unify-monogram.svg` | U‑V monogram with the four-point spark (Direction A), single colour (ink) | Header, wax seals, envelope card, statement ornament, favicon |
| `assets/logo/unify-monogram-ivory.svg` | Same monogram in ivory `#FAF5EA` | Fallback if the script can't recolour the monogram |
| `assets/logo/unify-lockup.svg` | Full lockup: monogram + UNIFY + EVENTS & EXPERIENCES, ink | Footer |

The script loads `unify-monogram.svg` as text and recolours every `fill` to `currentColor`, so one file serves gold (seal), ivory (on the film) and maroon (on paper). Keep that file as filled paths with no background rectangle.

---

## Run it locally

The monogram is fetched with `fetch()`, which browsers block on `file://`. Use any static server:

```bash
cd unify-site
python3 -m http.server 8000
# open http://localhost:8000
```

or `npx serve .`

---

## Structure

```
unify-site/
├── index.html              Page markup: invitation, header, menu, hero slideshow, envelope pocket, sixteen pages, footer, Enquire panel, gallery viewer
├── assets/
│   ├── css/main.css        All styles; design tokens at the top in :root
│   ├── js/main.js          Invitation, hero slideshow, scroll, routing, menu, Enquire panel, gallery + strips + viewer, clocks, counters, quiz, forms
│   ├── video/
│   │   ├── jaipur.mp4         Hero film (Jal Mahal, Jaipur) · 1600px wide, H.264, no audio, ~2.9 MB, loops
│   │   ├── jaipur-m.mp4       Same film at 720px (~0.4 MB), served to phones by main.js
│   │   ├── jaipur-poster.jpg  First frame; shown on the envelope card and while the film loads
│   │   └── (to come) hero-coast.mp4, hero-coast-m.mp4, hero-coast-poster.jpg, and the same three for hero-ghats
│   └── logo/               Monogram (ink + ivory) and lockup SVGs
├── CLAUDE.md               Handoff brief: positioning, rules, section-by-section content
├── .gitignore
└── README.md
```

## Brand tokens (`assets/css/main.css`, `:root`)

| Token | Value | Role |
|---|---|---|
| `--maroon` | `#6E1F2A` | Headings, links, wax seal, call-to-action band |
| `--marigold` | `#C99A4A` | Monogram on the seal, fine gold borders |
| `--ivory` | `#FAF5EA` | Text on the film |
| `--teal` | `#1F5F5B` | Form confirmation text |
| `--blush` | `#E8B9B0` | Small labels on maroon |
| `--paper` | `#F4EDE2` | Envelope and pocket stock, solid header |
| `--paper-in` | `#E9DFD0` | Inside of the envelope |

Type: **Noto Serif Display** for headings, **Noto Serif** for body text (Google Fonts, linked in `index.html`).

---

## How the page works

### 1. The invitation (`#intro`)
1. The envelope arrives on white. The visitor clicks the seal, anywhere on the envelope, or presses Enter or Space. If nobody does, it opens by itself after 9 seconds. **Skip** goes straight to the site.
2. `foldFlap()`: the flap folds back over its top edge. It's a flat `scaleY(1 → -1)` with the outside face swapping to the inside face when the flap is edge-on. There is deliberately no 3D here: a 3D flap slices through the card and flickers.
3. `pull()`: the card rises out of the pocket and keeps going until it fills the screen while the envelope sinks and fades. It is one Web Animation sampled from a single curve (60 keyframes), so it runs off the main thread with no second "pop". The card's top edge travels steadily to the top of the screen, and growth eases in from zero.
4. The overlay fades, the film is already playing beneath it, and the wordmark starts drifting down.

Timing knobs in `main.js`: `FD` (flap, 820 ms), `D` (pull, 3000 ms), and the `ss(...)` ranges inside `pull()` that control when growth and the envelope fade start.

**Open the invitation again** in the footer replays it. Visitors with *reduce motion* turned on get a short fade instead.

### 2. Hero slideshow (`.hero`)
- `position: fixed` and full screen, with one slide per destination category, crossfading (opacity only) every 7 seconds.
- Slide 1, Royal & Heritage, is the Jaipur film the invitation card hands off to. It plays muted, inline and looped. Screens 760px wide or narrower get `jaipur-m.mp4`. The content doc wants the Udaipur lake palace here; that's a footage swap.
- Slides 2 and 3 (Sand & Still Waters, Mountains & Sacred Ghats) are labelled dark placeholders. Add footage as `assets/video/hero-coast.mp4`, `hero-coast-m.mp4` and `hero-coast-poster.jpg` (and the same for `hero-ghats`), then swap the placeholder `<div>` for the `<video>` shown in the HTML comment.
- Reduced motion shows slide 1 only.
- **UNIFY** and **EVENTS & EXPERIENCES** start just under the header and float down to the bottom-left and bottom-right corners (`.hw`, 3.6 s). On phones both settle at bottom left.
- The film and the slideshow pause once the pocket fully covers them, to save battery.

### 3. Envelope pocket (`.sheet`) and invitation card (`.invite`)
- The pocket starts one screen down and scrolls up over the film. It has a gold hairline border and the broken half of the wax seal on its top edge.
- The white card inside rises slightly faster than the pocket for the first screen of scrolling (`--lift`, set in `onScroll()`), so it reads as the invite being pulled out.
- The header is clear over the film and turns the paper colour once the pocket reaches the top.

### 4. Pages and navigation
Hash routing, all in one file (`views` in `main.js`): `#home`, `#about`, `#services`, `#destinations`, `#royal`, `#coast`, `#ghats`, `#quiz`, `#process` (How we work), `#work`, `#gallery`, `#investment`, `#enquire` (team, contact and form), `#faq`, `#meaning` and `#terms`. Section links open their page and scroll to the section (`anchors`): `#standard`, `#occasions`, `#serve`, `#form`. The old prototype links `#experiences` and `#portfolio` redirect to `#services` and `#work`. Inner pages skip the film and open straight onto the pocket and card.

**Home**, in the content doc's order: About (photo pair, two teams with live New Jersey and Udaipur clocks) · Our philosophy · A quarter century of celebrations (25 · 100+ · 50+) · The Unify Standard · What we do · Celebrate across India (three category cards) · quiz teaser · a gallery strip · testimonials strip · three FAQs · the shared call-to-action band.

**Destinations**: `#destinations` is an overview of three categories, each with its own page: Royal & Heritage (`#royal`: Udaipur, Jodhpur, Jaipur, Vadodara), Sand & Still Waters (`#coast`: Goa, Diu, Kerala) and Mountains & Sacred Ghats (`#ghats`: The Himalayas, Mussoorie, Rishikesh, Banaras). Each place's plate is tagged with the photo the content doc suggests.

**Gallery** (`#gallery`): 24 placeholder tiles from the `G` array in `main.js`, filtered by Décor, Rituals, Families, Venues and Films. Home shows 12 of them in a horizontal strip. Any tile opens the fullscreen viewer (arrows, swipe, Esc). Add a 4th `src` field to an entry in `G` and the tile shows that file.

**Enquire tab**: a maroon tab on the right edge (bottom-right on phones) appears once you scroll past the film, on every page except Enquire. It opens a side panel with a short form.

The header keeps three links (Services · Destinations · Enquire) right of the centred monogram, with **Menu** on the left. Menu opens a full-screen paper overlay listing every page; it closes with Escape, keeps focus inside while open, and returns focus to the Menu button. On phones only the monogram and Menu show.

### 5. Destination quiz (`#quiz`)
Its own page. Six questions (guests, months, setting, feel, family roots, what guests should remember). `rankQuiz()` scores eleven places out of 13 and shows each as a % match:

| | Points |
|---|---|
| Setting | 0–3 |
| Feel | 0–3 (a homecoming also favours places that match your roots) |
| Family roots | 0–2 |
| What guests remember | 0–2 |
| Guest count | −1 to +1 (smaller places suit up to 250 guests; palace cities suit 250+) |
| Season | +2 in season, −2 out (tagged "Best enjoyed in another season") |

The tables (`SETTING`, `FEEL`, `ROOTS`, `REMEMBER`) sit next to `DEST` in `main.js` for tuning. The closest match shows straight away; the rest are blurred until the visitor adds an email. **Begin your enquiry** carries the matched categories, guest count and email into the enquiry form.

### 6. Enquiry form
Names, email, phone, where you live, destination categories, date, guests, budget band, message. Front-end only: it checks the names and email and shows a thank-you line. **It does not send anything**, and neither do the Enquire panel or the quiz email gate. Connect it to a form service (Formspree, Netlify Forms, or the client's CRM) before launch.

### 7. Placeholders
Anything the client hasn't supplied appears as a visible gold placeholder (`.draft`, e.g. `[__]`, `[$__]`, `[Founder name]`). Never replace one with an invented number, price, name, venue, logo or testimonial.

---

## Still placeholder

- [x] Logo SVGs: traced from the Direction A slides in "Unify — Logo Directions.pdf". Swap in the designer's master vectors when available
- [ ] Final venue film: swap `assets/video/jaipur.mp4`, `jaipur-m.mp4` and `jaipur-poster.jpg`, keeping the same names
- [ ] Event, destination and team photography for every `.plate` ("photo to come"; the category pages' tags are a shot list), and gallery photos and films (`G` in `main.js`)
- [ ] Hero footage: Udaipur lake palace for slide 1, and the coast and ghats slides
- [ ] Prices: collections, destination budget ranges, sample proposal, payment schedule
- [ ] Markcom numbers (100+ celebrations and 50+ awards are unverified, and 63+ awards has also been suggested; events delivered, cities and guests are `[__]`), founder name, team, client and hotel logos, partners
- [ ] Ritual descriptions on "Meaning behind the moment": cultural check
- [ ] Case studies and testimonials
- [ ] Contact details (email, phone, domain). No WhatsApp on the site, at the client's request
- [ ] Policies: changes and cancellation, guest visas, multi-faith weddings, terms
- [ ] Enquiry form backend

## Video export settings (for the final film)

```bash
ffmpeg -i source.mp4 -an -vf "scale='min(1600,iw)':-2,fps=30" \
  -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart \
  assets/video/jaipur.mp4
ffmpeg -ss 1 -i assets/video/jaipur.mp4 -frames:v 1 -q:v 4 assets/video/jaipur-poster.jpg
```
Aim for under 4 MB. `-an` strips audio and `+faststart` lets it start playing before it has fully downloaded.

## Deploy

Any static host works: GitHub Pages, Netlify or Vercel. Push the folder as-is with `index.html` at the root. Live preview: https://redtanjiro.github.io/unify-site/ (GitHub Pages from `main`). Bump `?v=` on the CSS and JS links whenever they change, so returning visitors get the new files.
