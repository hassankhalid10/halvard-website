# How Halvard works

For developers who want to change the code. To change texts, prices or colours, see [Customising](CUSTOMISING.md).

- [Ground rules](#ground-rules)
- [Files](#files)
- [How the page loads](#how-the-page-loads)
- [The stage and the scroll position](#the-stage-and-the-scroll-position)
- [Switching perfumes](#switching-perfumes)
- [The 3D scene](#the-3d-scene)
- [Without 3D](#without-3d)
- [Samples](#samples)
- [Motion and accessibility](#motion-and-accessibility)
- [Checking a change](#checking-a-change)
- [Troubleshooting](#troubleshooting)

## Ground rules

The site must open with a double-click on `index.html`, and work without internet. Browsers restrict pages opened from disk, which explains several choices:

| Choice | Reason |
| --- | --- |
| Classic scripts, not ES modules | Browsers block modules loaded from `file://` |
| Three.js bundled as one script that defines `THREE` | Same reason |
| Still images instead of textures loaded from files | WebGL can't use images read from `file://`. Labels and words are drawn on a canvas instead. |
| CSS masks use gradients, never image files | Image masks are blocked from `file://` |
| No font preloading | It causes errors from `file://` |

## Files

The page scripts load in this order with `defer`. They share one global object, `Halvard`.

| Script in `js/` | Job | Adds to `Halvard` |
| --- | --- | --- |
| `perfumes.js` | Data of the three perfumes | `PERFUMES`, `findPerfume`, `smoothstep` |
| `shop.js` | Sample vials, order form, every sample button | `syncSelection`, `bottlePrice` |
| `switcher.js` | State, controls and texts of the perfume switcher | `switcher` |
| `finder.js` | "Find your hour" | |
| `nav.js` | Menu: always on screen, shaded while scrolling and solid after the perfumes | |
| `reveal.js` | Plays an entrance when a section comes into view | |
| `story.js` | Stage, story texts, version without 3D, starting the 3D scene | |

`story.js` then loads Three.js and the scene scripts. Those share a second global, `HalvardScene`.

| Script in `js/scene/` | Job |
| --- | --- |
| `view.js` | Camera constants |
| `studio.js` | Key light, and the softboxes reflected in the glass |
| `backdrop.js` | Giant words, and the wavy edge between two backgrounds |
| `bottle-geometry.js` | Shapes of the glass and the liquid |
| `bottle.js` | Materials, label, cap and the light that follows the pointer |
| `ingredients.js` | Orange peel, peppercorns, tobacco leaves and resin |
| `index.js` | Camera, placement, sizing and the render loop |

In `css/`, `base.css` holds the variables and shared styles. Every other file styles the section it is named after.

`making.html`, the case study, is a separate page. It uses `base.css`, `making.css` and `reveal.js` only, and loads no 3D.

## How the page loads

1. The HTML shows the still bottle, and CSS plays the opening (about 2 seconds).
2. `story.js` starts the version without 3D, so scrolling works immediately.
3. After the page has loaded, Three.js and the scene scripts download.
4. When the opening has finished, or the visitor scrolls, the scene is built. Shaders are compiled in the background with `compileAsync`. Without this step the page froze for over a second.
5. The first frame is drawn, `.stage` gets the class `on`, and the canvas fades in over the still bottle.

For step 5 to be invisible, both bottles must be in the same place. `measureStill` in `js/scene/index.js` reads the position of `.still` from CSS and puts the 3D bottle there. The giant word is not measured: `drawWord` in `backdrop.js` and `.word` in `story.css` repeat the same sums, so change them together.

## The stage and the scroll position

`#story` contains the stage, a tall empty `.track`, and the perfumes section. The stage is `position: sticky`, so it stays in view while the rest scrolls over it.

`readScroll` turns scrolling into one number:

| Position | On screen |
| --- | --- |
| 0 | Opening |
| 1 | 6 pm |
| 2 | 9 pm |
| 3 | 1 am |
| 4 | Perfume switcher |

Each of these is a **look**: colours, liquid level, light and materials. `LOOKS` in `story.js` lists the four rooms of the story (0 to 3), then the three perfumes (4 to 6).

On every frame, `updateRooms` fades the texts and returns which look is being left (`from`), which is being entered (`to`), and the `progress` between them. Everything in the 3D scene is drawn from those values, so scrolling backwards needs no extra code.

## Switching perfumes

`switcher.js` knows nothing about 3D. It keeps three values:

- `previous` and `current`: indexes of the perfumes
- `progress`: 0 to 1 during a switch, otherwise `null`

`story.js` reads them on every frame. `direct` in `js/scene/index.js` then decides the timing of each part: the bottle drains, turns once, changes its cap, glass and label while it faces away, and refills.

If the visitor chooses again during a switch, the current one speeds up and the latest choice follows. Perfumes in between are skipped.

### The name on the bottle

`switcher.js` keeps what the visitor types in `switcher.owner`. On every frame the scene compares it with what each label has, and `printOwner` in `bottle.js` prints at most one outdated label: the one on show first, then the others. Printing one only when it was needed caused a pause in the middle of a switch.

The name is never saved or sent. The field is hidden without 3D, because it can't be printed on a still image.

## The 3D scene

**Drawing order.** Transparent layers are drawn from the inside out, set by `ORDER` in `bottle.js`: glass, liquid, liquid surface, reflections, label. The label comes last so that reflections can't hide it.

**Liquid.** `fill(level, slope)` in `bottle-geometry.js` rebuilds the liquid on every frame, so its surface stays level while the bottle tilts. Scrolling and switching add to the slope, which makes it slosh.

**Close-ups.** `placeCamera` moves the camera towards a point on the bottle while an hour is on screen, and back before the bottle crosses over. The backdrop travels with the camera, so the whole word stays readable. On phones, `keepAboveText` and `keepCloseUpAboveText` measure the text of each hour and keep the bottle above it.

**Units.** Positions named `x` and `y` in the lists of placements and ingredients are fractions of half the visible width and height, from -1 to 1. This keeps them valid on any screen shape.

**Cost.** The loop stops when the stage is off screen or the tab is hidden. Sharpness is limited to 1.75 times on large screens and 2 times on small ones.

### Updating Three.js

`vendor/three.js` is release 170, bundled into a classic script that defines a global `THREE`. Three.js itself ships ES modules, so a newer version has to be bundled the same way.

After updating, check the glass and liquid closely. `bottle.js` changes part of a built-in shader, and that part can change between releases.

## Without 3D

If a script fails to load, WebGL 2 is missing, or the graphics context is lost, `startFlatMode` takes over. It runs from scroll events, colours the page with CSS, changes the giant word and swaps the still image for each perfume. During the story `pourStill` drains the bottle: it shows `bottle.webp` below the liquid level and `bottle-empty.webp` above it.

To see it, block `vendor/three.js` in the Network panel of the browser's developer tools and reload.

## Samples

The three vial checkboxes are the only record of what is selected. Any button with `data-add="<perfume id>"` changes the matching checkbox. `syncSelection` then updates the summary, total, menu count and every button label, and `announceSample` tells screen readers what changed. To add another sample button, give it that attribute and call `Halvard.syncSelection()`.

## Motion and accessibility

- With "reduce motion" switched on, CSS animations and transitions are off, perfumes change at once, and the camera, bottle and ingredients don't move on their own.
- `reveal.js` adds `.waiting` to elements with `data-reveal`, and removes it when 40% of the element is visible or something inside it gets focus. Write the normal style as the final state and `.waiting` as the start, so content stays visible if the script fails.
- The canvas and giant words are hidden from screen readers. The real texts are in the HTML or filled in from `PERFUMES`.
- Nothing plays sound, moves to another perfume by itself or locks scrolling.

## Checking a change

There are no automated tests in this repository. After a change, check these by hand:

- Open `index.html` with a double-click. The console should be empty.
- Reload and watch the opening. The bottle should not jump when 3D takes over.
- Scroll through the story at 1440 px and 390 px wide. Text should stay clear of the bottle.
- Type a name, then switch perfumes. It should be on all three bottles, and disappear when the field is cleared.
- Switch perfumes quickly with the buttons, arrow keys and a swipe. Bottle, text and background should always match.
- Add and remove samples in every section. The menu count and total should follow.
- Use the page with only the keyboard.
- Repeat with "reduce motion" on, and with `vendor/three.js` blocked.

## Troubleshooting

| Problem | Likely cause |
| --- | --- |
| Only the still bottle shows | See the console for "3D is off" and the reason. Often hardware acceleration is turned off in the browser. |
| 3D fails after adding a perfume | An ingredient path in `ingredients.js` has too few stops |
| Bottle jumps when 3D appears | `bottle.webp` no longer matches the 3D bottle |
| Giant word jumps when 3D appears | `.word` and `drawWord` no longer match |
| Text overlaps the bottle on phones | The opening text is taller than `--text` allows in `story.css` |
| An image mask or a module doesn't load | It is blocked when opened from disk, see [Ground rules](#ground-rules) |
