# Filtry Cafe — landing page

An animated single-page landing site for **Filtry Cafe / Cafe Filtry Dobra Kawa**,
Juliana Ursyna Niemcewicza 3, 02-022 Warszawa (Stara Ochota).

No build step, no dependencies, no CDN calls. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8899
# → http://localhost:8899
```

## What's in here

```
index.html              markup + JSON-LD LocalBusiness data
assets/css/style.css    design system, layout, all keyframes
assets/css/fonts.css    @font-face for the self-hosted variable fonts
assets/js/main.js       preloader, scroll engine, sequences, lightbox, hours logic
assets/js/lqip.js       inline 16px blur-up placeholders (one per photo)
assets/img/             46 curated photos, 1600px wide
assets/fonts/           Fraunces + Inter (latin + latin-ext for Polish diacritics)
```

## Sections

1. **Preloader** — a droplet that fills with coffee against real image-load progress, then wipes away.
2. **Hero** — 4-photo Ken Burns slideshow, character-by-character wordmark, drifting steam.
3. **Ticker** — infinite marquee.
4. **Story** — parallax photo stack, floating `est. 2007` badge, animated counters.
5. **Craft** — a 4-step sticky scroll sequence (bean → brew → cup → cake).
6. **Menu** — animated tab switcher with a sticky photo.
7. **Gallery** — two auto-drifting strips, draggable, click to open the lightbox.
8. **Loved for** — animated bars built from Google's review topics.
9. **Visit** — hours table that highlights today, plus a live open/closed pill.
10. **Footer** — outlined wordmark that fills on hover.

Plus: custom cursor with contextual labels, magnetic buttons, scroll progress bar,
film grain, blur-up image loading, and a full `prefers-reduced-motion` fallback that
flattens the sticky sequence and disables the animations.

## Accessibility & compatibility notes

Audited 2026-08-25. Lighthouse mobile: accessibility 100, best practices 100, SEO 100.
Slow-4G / 4×-CPU lab run: LCP 1.39 s, CLS 0.00.

- Gallery frames are `role="button"` with `tabindex="0"` and answer Enter/Space; the
  duplicated frames that make the drift loop seamless are `aria-hidden` and untabbable.
- The lightbox moves focus in, traps Tab, closes on Escape, and restores focus on exit.
- Menu tabs implement the full tablist pattern (roving tabindex, arrow/Home/End keys,
  `aria-selected`, `aria-controls`, `role="tabpanel"`).
- The mobile sheet uses `visibility:hidden` when closed so its links leave the tab order.
- Every interactive element has a visible `:focus-visible` ring.
- All body text clears 4.5:1; the light Menu section sits at 6.35:1.
- `svh` units are paired with `vh` fallbacks and `backdrop-filter` carries the
  `-webkit-` prefix, so Safari ≥ 14 and older Chromium degrade cleanly.

Deliberately not done: `width`/`height` attributes on `<img>`. Every image sits in a
container with a fixed `aspect-ratio`, so measured CLS is already 0.00.

## Content provenance — please read before going live

Everything factual on the page came from the café's public Google Maps listing on
**2026-08-25**, not from invention:

- rating 4.7 / 1,090 reviews, the review-topic counts, and the quoted review
- opening hours, address, plus code, phone number
- menu item **names** (Flat White, Tonic Espresso, Matcha Latte with Plant Milk,
  Filter Coffee, Orange Matcha, Carrot Cake, Americano, Cappuccino, Hand Brew…)
- the attribute chips (dogs allowed, good for laptops, vegan options, and so on)

Two things to know:

- **No prices are shown.** I only had Google's "zł 20–40 per person" band, so the page
  says exactly that and points at the board. Don't add prices you haven't confirmed.
- **The photos are user- and owner-submitted images from the Google Maps listing.**
  Individual reviewers hold the copyright to most of them. They're fine for a mockup,
  but swap in the café's own licensed photography before publishing anything public.
  The filenames map to their role (`hero-*`, `int-*`, `cof-*`, `food-*`, `det-*`), so
  replacing a file in `assets/img/` is all it takes — nothing else needs to change.

`filtrycafe.pl` was the café's old domain; it has lapsed and now serves an unrelated
betting site, so nothing on this page links to it. The live channels are Instagram
[@filtrydobrakawa](https://www.instagram.com/filtrydobrakawa/) and
[Facebook](https://www.facebook.com/filtry.dobrakawa/).
