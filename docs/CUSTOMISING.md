# Customising Halvard

Where to make common changes, and what else each one affects. Edit a file, save it and reload the page. There is no build step.

- [Texts and prices](#texts-and-prices)
- [Colours and fonts](#colours-and-fonts)
- [Perfumes](#perfumes)
- [The story](#the-story)
- [Find your hour](#find-your-hour)
- [Images](#images)
- [Before using it for a real shop](#before-using-it-for-a-real-shop)

## Texts and prices

| To change | Edit |
| --- | --- |
| Opening and story texts | The `.panel` elements in [index.html](../index.html) |
| Perfume names and texts | `PERFUMES` in [js/perfumes.js](../js/perfumes.js) |
| The House, sample instructions and footer | Their sections in [index.html](../index.html) |
| Bottle price, sample price and currency | `BOTTLE_PRICE`, `SAMPLE_PRICE` and `CURRENCY` in [js/shop.js](../js/shop.js) |
| Messages of the order form | `submitOrder` in [js/shop.js](../js/shop.js) |
| The case study | [making.html](../making.html). Its scores and sizes are typed in by hand, so measure again after large changes. |
| Page title and description | `<title>` and `<meta name="description">` in [index.html](../index.html) |

Perfume names also appear in the "Strongest now" links and image descriptions in `index.html`. The [redesign plan](PLAN.md#new-text) has the writing rules.

On phones, the opening bottle is sized to leave room for the text below it. If you make that text longer, raise `--text` under `.still` in [css/story.css](../css/story.css).

## Colours and fonts

Page colours, font names and the shared easing curve are variables in `:root`, in [css/base.css](../css/base.css). Brass (`--brass`) is reserved mainly for things people can press.

To replace the heading font, Marcellus, change it in all of these places, because the name is also drawn into the 3D scene:

1. The font file and its rule in [fonts/fonts.css](../fonts/fonts.css)
2. `--big` in [css/base.css](../css/base.css)
3. `WORD_FONT` in [js/scene/backdrop.js](../js/scene/backdrop.js)
4. `createLabelTexture` in [js/scene/bottle.js](../js/scene/bottle.js)
5. `loadFonts` in [js/scene/index.js](../js/scene/index.js)
6. `paintLook` in [js/story.js](../js/story.js), and the `4.376` in [css/story.css](../css/story.css), which is the width of HALVARD divided by the font size

The printed label in the still images keeps the old font until you [replace them](#images).

## Perfumes

Each entry of `PERFUMES` in [js/perfumes.js](../js/perfumes.js) holds one perfume.

| Field | Used for |
| --- | --- |
| `id` | Links and buttons, such as `data-open="vetiver"` in `index.html` |
| `name`, `line`, `story`, `facts`, `notes` | Texts in the switcher. `notes` are first, heart and base, in that order. |
| `reason` | The sentence under the recommendation in "Find your hour" |
| `image` | The start of its file names in `images/` |
| `background`, `foreground` | Background and text colours |
| `liquid` | The surface line of the liquid in "Find your hour" |
| `look` | How the 3D bottle is made, see below |

| Field in `look` | Meaning |
| --- | --- |
| `word` | Colour of the giant name behind the bottle |
| `liquid`, `glow` | Colour of the perfume, and how much it glows |
| `glass` | Tint of the glass. `#ffffff` is clear. |
| `cap`, `ring` | Metal colours of the cap and the ring under it |
| `ink` | Colour of the printed label |
| `light`, `lightPower` | Colour and strength of the main light |
| `reflections` | Strength of the studio reflections |

Changing a colour here updates the 3D bottle only. The still images keep their old colours.

### Adding a fourth perfume

1. Add an entry to `PERFUMES`.
2. Add one stop to the end of every `path` in [js/scene/ingredients.js](../js/scene/ingredients.js). Without it the 3D scene stops with an error.
3. Add four images, named after its `image` field: `name.webp`, `name-empty.webp`, `vial-name.webp` and `vial-cap-name.webp`.
4. Give it an hour in `perfumeForHour`, and a curve in `CURVES`, both in [js/finder.js](../js/finder.js).
5. Update the layouts made for three: the progress line (`100% / 3`) in [css/perfumes.css](../css/perfumes.css) and the columns of `.vials` in [css/samples.css](../css/samples.css).
6. Change the texts that say "three" in `index.html`.

## The story

| To change | Edit |
| --- | --- |
| Title, colours and liquid level of each scene | `ROOMS` in [js/story.js](../js/story.js) |
| Where the bottle stands in each scene | `PLACEMENTS` and `SMALL_PLACEMENTS` in [js/scene/index.js](../js/scene/index.js) |
| Close-ups | `CLOSE_UPS` and `SMALL_CLOSE_UPS` in [js/scene/index.js](../js/scene/index.js) |
| Where the bottle stands on the opening screen | `.still` in [css/story.css](../css/story.css). The 3D bottle follows it. |
| Opening animation | The keyframes `wake`, `sweep`, `spread` and `rise` in [css/story.css](../css/story.css) |
| How much scrolling the story takes | The height of `.track` in [css/story.css](../css/story.css) |
| Path of each ingredient | `createItems` in [js/scene/ingredients.js](../js/scene/ingredients.js) |
| Size and longest name on the label | `OWNER_SIZE` and `OWNER_WIDTH` in [js/scene/bottle.js](../js/scene/bottle.js), and `maxlength` of `#owner` in [index.html](../index.html) |
| Speed of a perfume switch | `DURATION` in [js/switcher.js](../js/switcher.js) |

The "small" lists apply to screens up to 900 px wide.

`level` in `ROOMS` runs from -1 (empty) to 1 (full), and also sets where the hour marks are printed on the bottle. If you change one:

- Check that the liquid still doesn't cross the label. The name is placed between the levels of 9 pm and 1 am.
- Replace `images/bottle.webp`, which shows the same marks. Otherwise the label jumps when 3D takes over.

## Find your hour

All of this is in [js/finder.js](../js/finder.js).

| To change | Edit |
| --- | --- |
| Which perfume is recommended at which time | `perfumeForHour` |
| Shape and labels of the hills | `CURVES`. They are an illustration, not measured data. |
| Colours of the sky | `SKY` |
| How far the bottle empties | `FULL` and `LOW` |

Hours continue past midnight, so 26 means 2 am. To change the range, edit `FIRST_HOUR` and `LAST_HOUR` here, `min` and `max` of the slider in `index.html`, and the first and last stops of `SKY`.

## Images

All product images were rendered from the site's own 3D bottle. The scripts that made them are not in this repository, so a changed bottle needs new images made by hand or with a new script.

| Files | Size in pixels | Shown in |
| --- | --- | --- |
| `bottle.webp` | 959 × 1339 | Opening, and the story without 3D |
| `cold-iron.webp` and the other two perfumes | 671 × 937 | Find your hour, and the switcher without 3D |
| `cold-iron-empty.webp` and the other two | 671 × 937 | Find your hour, behind the full bottle |
| `vial-empty.webp`, `vial-*.webp`, `vial-cap-*.webp` | 230 × 880 | Sample box |
| `detail-cap.webp` | 1000 × 1250 | The House |
| `detail-glass.webp`, `detail-liquid.webp` | 800 × 1000 | The House |

Bottles and vials have transparent backgrounds. Keep the sizes and the position of the object within the frame, because full and empty images are laid over each other.

## Before using it for a real shop

- Replace the fictional perfumes, prices and the text of "The House".
- Connect the order form in `submitOrder`, in [js/shop.js](../js/shop.js). It currently sends nothing.
- Replace the "concept project" note in the footer and in the message after ordering.
- Add what a real shop needs, such as checkout, privacy and contact details.
- Test in Safari and Firefox, on real phones and with a screen reader.
