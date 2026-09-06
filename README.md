# tojpaj.github.io

Personal site. Static HTML plus one stylesheet. No build step, no dependencies, no external
requests. Deploys to GitHub Pages as-is.

| File | Purpose |
|---|---|
Nav order across all pages: **Work, Writing, CV, About**.

| File | Purpose |
|---|---|
| `index.html` | Work. Header, a full-viewport card carousel, and eight hidden detail panels. |
| `writing.html` | Writing. Essays and notes. |
| `cv.html` | Minimal CV: bio, Download-PDF, short About, Experience, Education; the PDF carries full detail (skills, awards, societies, projects). |
| `about.html` | Personal: Camera roll, On Repeat, On Screen, Favorite Reads, Life list, The Workspace photos, and Say hello closing with socials. |
| `style.css` | Shared. |
| `site.js` | Shared: custom cursor, theme toggle, detail-overlay open/close, carousel arrows. |
| `fonts/inter-variable.woff2` | Self-hosted Inter (variable, weights 100-900), same-origin. |
| `JapjotSingh_CV.pdf` | The downloadable CV, linked from cv.html and the footer. |

## Deploy

```bash
cd ~/tojpaj.github.io
git init -b main
git add .
git commit -m "Initial site"
git remote add origin git@github.com:tojpaj/tojpaj.github.io.git
git push -u origin main
```

Then: repo Settings -> Pages -> Source: *Deploy from a branch* -> `main` / `/ (root)`.
Live at https://tojpaj.github.io within a minute or two.

The repo must be **named exactly `tojpaj.github.io`** and be **public** for a free account.

## Custom domain

Add a `CNAME` file containing the bare domain (e.g. `japjotsingh.com`), point a DNS
`ALIAS`/`ANAME` at `tojpaj.github.io`, then tick *Enforce HTTPS* in Settings -> Pages.

## Adding images to the cards

Each card's `.panel` currently holds only a CSS gradient. To use a real image:

```html
<div class="panel g3"><img src="img/hawkeye.jpg" alt="HawkEYE quadcopter in flight"></div>
```

The gradient stays as the backdrop while the image loads. Crop to **3:2** to fit the panel
exactly; `object-fit: cover` handles anything else. Keep images under ~300 KB.

Each card's gradient class (`g1`-`g6`) is reused on its matching `.detail-panel` in the
detail view, so swapping a card's image also updates its detail panel - update both
`<div class="panel gN">` and `<div class="detail-panel gN">` together.

`sidequests.html`'s four photo categories (`g9`-`g12`) use `.roll`/`.roll-item` instead of
`.panel` - a plain horizontal strip, no click-to-expand. Add more photos to a category by
adding more `<div class="roll-item gN">...</div>` siblings inside that `.roll`; it scrolls
natively (wheel, trackpad, touch) with no JS and no arrows, matching the reference site's own
"camera roll" - confirmed directly that its equivalent strip has no working drag-to-scroll or
arrow buttons either, just native `overflow-x` scroll dressed up with a `cursor: grab` style
that isn't actually wired to anything.

## Design notes

Geometry, type, colour, and motion were all measured off the reference (ajwaxman.com) with live
computed styles rather than estimated.

**Typography** - self-hosted **Inter** variable woff2 (`fonts/`, `@font-face`, same-origin, no
CDN). The scale matches the reference exactly: name/nav/tagline 20px (name is weight **400**, not
bold), card title 20/500 with 17.5px meta, list-row title 20 / value 17.5, eyebrow labels 15px
with 1.5px tracking uppercase, and the About hero **bio at 40px / weight 500 / -1px** wrapping
~1120px wide. Body reading text stays 16px.

**Colour** - two warm-grey tiers, as the reference uses: `--muted` (stone-500) for nav / tagline /
prose, and `--muted2` (stone-400 light, stone-500 dark) for the lighter secondary text - eyebrows,
list values, card meta. Light bg #fff, dark bg #0c0a09.

**Layout** - content hangs to the right of the header in an asymmetric left gutter (`--gutter`,
~170px on wide screens, collapsing to 0 below 900px), so the name/nav sit at the page inset while
the bio/eyebrows/lists are indented - the reference's signature layout. Camera-roll photo strips
break back left out of that gutter toward the header inset. Header ~98px.

**Cursor** - a small white dot with `mix-blend-mode: difference` (it inverts whatever is under it,
so it stays crisp on any background), growing over links/buttons. This is a deliberate choice over
the reference's fainter translucent disc - the owner preferred the stronger presence. (`--cursor-bg`
is still defined in the palette blocks so the disc variant can be restored instantly if wanted.)
Gated behind `pointer:fine` + reduced-motion, so touch devices keep the native cursor.

**Mobile** - the header stacks (name-block above a wrapping nav) below 767px so nothing overflows a
phone; the content gutter collapses to 0; Work cards stack vertically; the On Repeat hover-preview
and the custom cursor are both disabled (no hover / `pointer:coarse`); rolls stay horizontally
swipeable.

**Layout**

- Cards `clamp(300px, 36.4vw, 700px)` wide, so they track the viewport at every width
- Panel **3:2**, radius **15px**, 60px gap between cards
- Track padding `10px 10.4vw 80px`, `align-items: flex-end` so cards sit on a common baseline
- Header exactly 80px, aligned to the same `10.4vw` inset as the first card
- Card captions are **title plus meta only** - no description text

**Motion**

- `--spring` is a CSS `linear()` curve that overshoots to ~1.205 before settling. Reused for
  hover, press and entrance so everything shares one physical feel.
- Hover `scale(1.015)`, press `scale(0.98)`, both 650ms on the spring
- Entrance from `scale(.985) translateY(3px)`, staggered 70ms apart via the inline `--i`
- All motion gated behind `prefers-reduced-motion`

**Carousel** - native `overflow-x: auto` with `scroll-snap` and a hidden scrollbar; the arrows
call `scrollBy()`. Chosen over a JS transform track so it works with touch and trackpad
natively, is keyboard-navigable (focus the rail, then arrow keys), and degrades to a plain
scroll strip if JS fails. Every card stays in the DOM regardless of scroll position, so
crawlers, screen readers and print get all six.

**Detail overlay** - clicking a card opens an in-page panel (title, the fuller write-up that
used to live on the card, and a "Visit" link to the same external destination the card's
`href` always pointed to). It's a pure state toggle: the URL never changes, refreshing mid-view
always returns to the grid - matched to the reference site's own behaviour rather than assumed.
Caught mid-transition on the reference, the grid and the detail content are two independent
layers crossfading in place (opacity only), *not* one element morphing from card to detail -
the incoming layer just reuses the same `enter` keyframe pop already built for card entrance,
which is what actually reads as a "jump." Cards stay real `<a href>` elements pointing at their
destination; `site.js` intercepts the click and opens the panel instead, so with JS disabled a
click still goes straight to the real destination - zero regression versus a plain link.
Dismiss three ways: the back-chevron, clicking the backdrop, or `Escape`. Opening/closing never
touches the carousel's scroll position, since the overlay is a separate layer on top of it, not
a rebuild of it.

**Custom cursor** - a single tracking dot (`site.js`), eased toward the pointer every frame
rather than snapping to it, growing over links and buttons. Uses `mix-blend-mode: difference`
against a white fill so it stays visible over any background without per-context colour logic.
Gated behind `matchMedia('(pointer: fine)')` and `prefers-reduced-motion` - touch devices and
motion-sensitive users just keep the native cursor, the class that hides it is never added.

**Theme** - light is the hard default regardless of OS/browser preference: an inline script at
the top of every page's `<head>` (before the stylesheet loads, so there's no flash of the wrong
theme) sets `data-theme="light"` unless `localStorage` says `dark`. The toggle button
(`site.js`) flips it and persists the choice, so it carries across pages and reloads. The
`prefers-color-scheme: dark` media query in `style.css` only matters for the no-JS case, since
the inline script always wins once it runs.

**Page transitions** - cross-page navigation uses the native CSS View Transitions API
(`@view-transition { navigation: auto }` in `style.css`), which gives a soft crossfade between
pages instead of a hard reload flash, with no JS router needed. `header` additionally carries a
stable `view-transition-name`, so Chrome recognises it as the same persistent element across a
navigation and doesn't animate it at all - only the content beneath it crossfades. Checked
directly against the reference site: it uses the same base rule but does not pin its header,
so this is a small deliberate improvement on it, not a copy of it. Falls back to a plain
navigation with no transition in browsers that don't support the API yet - nothing breaks.

**Sidequests page** - deliberately matches the reference site's About page interface, not its
content: the flat `.eyebrow`-labelled sections (no big `<h2>` wrappers), the camera-roll photo
strips, and the row-list-with-hover-preview pattern (`.rows-preview`) are all measured off and
built to match ajwaxman.com/about directly. What's *in* those sections is only real, verified
content about this site's own owner - Bands/Drone shots/DJ/Surf (placeholders pending real
photos) and On Repeat (real, live-fetched Spotify tracks, clean URLs with no tracking params).
The reference page's own personal categories - Recent Shows, Favorite Reads, Life, The
Workspace - aren't reproduced, since there's no real content to put in them and inventing a
fake reading list or concert history would violate the accuracy standard the rest of this site
holds to. Add them for real if and when there's real content.

The hover-preview mechanism (`.rows-preview` in `site.js`) is generic: any `.rows` list can opt
in by wrapping it in `.rows-preview` with a `.preview-panel` alongside it, and adding
`data-preview-art`/`data-preview-title`/`data-preview-sub` to each `.row`. Hidden entirely on
narrow/touch viewports (`max-width:900px`), since there's no hover to preview on touch.

## Keeping the CV in sync

`JapjotSingh_CV.pdf` is a copy. After rebuilding the LaTeX source:

```bash
cp ~/mit-phd-application/cv/JapjotSingh_CV_Academic.pdf ~/tojpaj.github.io/JapjotSingh_CV.pdf
```
