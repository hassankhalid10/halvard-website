# Halvard

A landing page for Halvard, a concept perfume house for men. A 3D glass bottle drains from 6 pm to 1 am as you scroll, then refills as each of the three perfumes.

![The Halvard home page, with a glass perfume bottle in front of the word HALVARD](docs/screenshot.png)

> **Concept project.** The perfumes and prices are fictional, and the order form validates its input but sends nothing.

## Features

- **Opening.** Light sweeps across a dark bottle, then the name spreads out from behind it. Scrolling skips it.
- **Scroll-driven 3D story.** The camera moves in on the cap, the label and the last of the perfume as the hours pass. A glass bottle with real refraction, a level liquid surface that sloshes as you scroll, a knurled steel cap, and ingredients that drift in and out for each hour.
- **Light that follows the pointer.** The edges of the glass brighten and a soft streak moves across the front.
- **Fast start.** A still bottle shows at once. The 3D scene prepares after the opening and fades in over it.
- **Menu.** Stays at the top, hides while you scroll down, and counts your samples.
- **Perfume switcher.** One 3D bottle for three perfumes. Choosing one drains the bottle, turns it, and refills it with a new colour, cap, glass, label, light and set of ingredients. Works with tabs, arrows, arrow keys and swipes.
- **Find your hour.** Drag a slider to a time of night. The sky darkens, the bottle empties and the page recommends a perfume, over a chart of how each one rises and fades.
- **The House.** Close-ups of the cap, glass and perfume, uncovered as you scroll.
- **Sample box.** A gift box opens to show three vials. Tap one to fill it and close its cap. The total, the menu count and every "Add a sample" button on the page stay in sync.
- **Works without 3D.** If WebGL is unavailable, the page shows a still bottle with the same text and the same scroll story.
- **Accessible.** Skip link, keyboard-operable controls, visible focus, live regions for results, and support for `prefers-reduced-motion`.
- **Responsive.** Separate bottle placement and type sizes for small screens, down to 320 px wide and for phones held sideways.

## Tech stack

| Part | Choice |
| --- | --- |
| Markup and styles | HTML and plain CSS, no framework |
| Scripts | Vanilla JavaScript |
| 3D | [Three.js](https://threejs.org/) r170, bundled in `vendor/` |
| Fonts | Marcellus and Instrument Sans, self-hosted in `fonts/` |
| Build step | None |

The site has no dependencies to install and makes no requests to other servers.

## Getting started

Clone the repository:

```bash
git clone https://github.com/hassankhalid10/halvard-website.git
cd halvard-website
```

Then double-click `index.html` to open it in your browser. Everything works this way, including the 3D bottle.

To run it on localhost instead, use any one of these.

**Python**

```bash
python -m http.server 8000
```

Open <http://localhost:8000>. On macOS or Linux the command may be `python3`.

**Node.js**

```bash
npx serve
```

Open the address it prints.

**VS Code**

Install the Live Server extension, right-click `index.html` and choose **Open with Live Server**.

## Project structure

```text
halvard-website/
├── index.html              Page markup
├── css/
│   ├── base.css            Colours, fonts, buttons and resets
│   ├── nav.css             Menu
│   ├── story.css           Scrolling story at the top of the page
│   ├── perfumes.css        Perfume switcher
│   ├── finder.css          "Find your hour" slider and chart
│   ├── house.css           "The House" and its close-ups
│   ├── samples.css         Sample box and order form
│   └── footer.css          Footer, with the wordmark that fills
├── js/
│   ├── perfumes.js         Names, texts and looks of the three perfumes
│   ├── shop.js             Order form and sample buttons
│   ├── switcher.js         Perfume switcher
│   ├── finder.js           "Find your hour" slider, sky and chart
│   ├── nav.js              Menu behaviour
│   ├── reveal.js           Plays an entrance when a section comes into view
│   ├── story.js            Stage for the story and perfumes, and the fallback without 3D
│   └── scene/              3D scene, loaded by story.js in this order after Three.js
│       ├── view.js             Shared camera constants
│       ├── studio.js           Lighting and environment map
│       ├── backdrop.js         Giant words and the transition between hours
│       ├── bottle-geometry.js  Shapes of the glass and the liquid
│       ├── bottle.js           Glass, liquid, label and cap
│       ├── ingredients.js      Orange peel, peppercorns, leaves and resin
│       └── index.js            Renderer, camera, sizing and render loop
├── fonts/                  Self-hosted fonts and their licences
├── images/                 Still bottles, sample vials, close-ups and the favicon
├── vendor/                 Three.js and its licence
└── docs/                   Redesign plan and the screenshot used in this README
```

## Customisation

| To change | Edit |
| --- | --- |
| Perfume names, texts, notes, colours, glass and cap | `PERFUMES` in [js/perfumes.js](js/perfumes.js). The bottles, vials and close-ups in `images/` don't change with it. |
| Bottle price, sample price and currency | `BOTTLE_PRICE`, `SAMPLE_PRICE` and `CURRENCY` in [js/shop.js](js/shop.js) |
| Which perfume is recommended for which hour | `perfumeForHour` in [js/finder.js](js/finder.js) |
| Colours, liquid level and title of each hour in the story | `ROOMS` in [js/story.js](js/story.js). The levels are also printed on the bottle in `images/bottle.webp`. |
| Story text | The `.panel` elements in [index.html](index.html) |
| Page colours and fonts | `:root` in [css/base.css](css/base.css) |
| Close-ups in the story | `CLOSE_UPS` and `SMALL_CLOSE_UPS` in [js/scene/index.js](js/scene/index.js) |
| Opening animation | The opening section of [css/story.css](css/story.css) |
| Where the bottle sits in each hour | `PLACEMENTS` in [js/scene/index.js](js/scene/index.js). For the opening screen, edit `.still` in [css/story.css](css/story.css); the 3D bottle follows it. |

## Deployment

The site is static, so any static host works: upload the folder as it is.

To publish with GitHub Pages, open the repository's **Settings → Pages**, choose **Deploy from a branch**, and select `main` and `/ (root)`.

## Before going live

- Replace the fictional prices.
- Connect the order form to a shop or email service. The place to do it is `submitOrder` in [js/shop.js](js/shop.js).
- Replace the "concept project" note in the footer of [index.html](index.html), and the confirmation message in `submitOrder`.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. Browsers without WebGL 2 get the still bottle.

## Credits

- [Three.js](https://threejs.org/), MIT licence: [vendor/three-LICENSE.txt](vendor/three-LICENSE.txt)
- Marcellus, SIL Open Font License 1.1: [fonts/marcellus-LICENSE.txt](fonts/marcellus-LICENSE.txt)
- Instrument Sans, SIL Open Font License 1.1: [fonts/instrument-sans-LICENSE.txt](fonts/instrument-sans-LICENSE.txt)

Halvard is a fictional brand created for this project.
