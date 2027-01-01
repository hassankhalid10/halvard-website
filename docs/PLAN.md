# Halvard redesign plan

**Status:** done. All four steps are built and tested. What could not be tested here is listed under [Not checked yet](#not-checked-yet).

## Goal

Turn Halvard into a luxury, motion-led portfolio piece. The 3D bottle and the 6 pm to 1 am story stay. The rest of the page is raised to the same standard.

## Decisions

| Topic | Decision |
| --- | --- |
| Purpose | Portfolio piece, not a real shop |
| Where it runs | On this computer only, with no hosting |
| Tech | Current HTML, CSS, JavaScript and Three.js, with no build step |
| Animation | Plain JavaScript, CSS and Three.js. GSAP turned out not to be needed. |
| Images | Rendered from the existing 3D bottle, because there is no product photography |
| Main interaction | One live 3D bottle that switches between the perfumes (step 2) |
| Order form | Stays a demo and sends nothing |
| Out of scope | Hosting, checkout, sitemap, canonical URL and social tags |

The site must keep opening with a double-click on `index.html`, and must work without internet.

## The idea behind the hours

A perfume changes after you put it on. Light notes fade first and heavy notes last longest. The site tells this as one evening:

| Hour | Label to add | What you smell | Perfume |
| --- | --- | --- | --- |
| 6 PM | First impression | Bergamot, black pepper | Cold Iron |
| 9 PM | The heart | Leather, tobacco leaf | Saddle & Smoke |
| 1 AM | What lasts | Oud, amber resin | Black Meridian |

The site doesn't explain this clearly today. The new wording is in [New text](#new-text).

## Starting point

Measured locally with Lighthouse. Mobile is simulated, not a real phone.

| Measure | Desktop | Mobile |
| --- | --- | --- |
| Performance score | 71 | 70 |
| Longest freeze while loading | 1.1 s | 4.3 s |
| Accessibility score | 100 | 100 |
| Page size | 244 KB | 244 KB |

## Step 1: loading, menu and cleanup

- [x] **Find the cause of the freeze.** Time each part of the 3D setup.
- [x] **Show a still bottle first.** Render it from the 3D scene and save it in `images/`.
- [x] **Load the 3D in stages.** Fade it in over the still image.
- [x] **Add a sticky menu.** Logo, links and a live "Samples (0)" count. It first hid on scroll down. Since January 2027 it always stays on screen.
- [x] **Rewrite the text.** Use simple, elegant wording that tells a first-time visitor what Halvard is and explains the hours. See [New text](#new-text).
- [x] **Clean up.** Add a favicon, remove "(placeholder price)" from the page, and replace the "Demo shop" line with a "Concept project" note in the footer.
- [x] **Test and compare.** Take before and after screenshots and scores.

**Files:** `index.html`, `css/story.css`, `css/nav.css` (new), `js/shop.js`, `js/story.js`, `js/scene/`, `images/` (new)

**Done when:**

- No freeze is longer than 200 ms on this computer in the desktop test
- The change from still image to 3D has no visible jump
- The menu works in every section, by keyboard, and at 390 px wide
- There are no console errors
- Someone new to the site can say what Halvard sells, and what the hours mean, after reading the hero and story

**Result:** the freeze came from the browser preparing the 3D materials (shaders), not from the bottle's shape. They are now prepared in the background, so the glass didn't need to be simplified.

| Measure | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | --- | --- | --- | --- |
| Performance score | 71 | 100 | 70 | 76 |
| Longest freeze while loading | 1.1 s | 0.11 s | 4.3 s | 0.65 s |
| Accessibility score | 100 | 100 | 100 | 100 |
| Page size | 244 KB | 348 KB | 244 KB | 348 KB |

The extra size is mostly the still bottle image.

## New text

In use on the site since step 1, in `index.html` and `js/shop.js`.

**Writing rules**

- Short sentences and everyday words
- Say what it smells like and when to wear it
- Explain or avoid perfume jargon
- Open each perfume with one short line, then a small scene, then the facts
- Stay calm and confident, with no hype such as "best" or "ultimate"
- Make no claims a fictional brand can't support, such as awards, reviews or exact wear time

### Hero

| Part | New text |
| --- | --- |
| Heading | Perfume for men, made for the evening |
| Text | Three perfumes: one for arriving, one for dinner, one for late at night. Try them at home before you choose. |
| Button | Try the samples |
| Scroll cue | Scroll to see how a perfume changes through the night |

### Story

| Hour | Heading | Text | Link |
| --- | --- | --- | --- |
| 6 PM: First impression | Fresh and sharp | Citrus and black pepper. This is what people notice first, and it fades first too. | Strongest now: Cold Iron |
| 9 PM: The heart | Warm and close | Leather and tobacco come through as the perfume warms on your skin. | Strongest now: Saddle & Smoke |
| 1 AM: What lasts | Deep and quiet | Oud and amber stay close to your skin, long after the rest has faded. | Strongest now: Black Meridian |

### Perfumes

Section heading: **Three perfumes for one evening**

**Cold Iron**

- **Opening line:** Cold air and a clean shirt.
- **Description:** You step in from the cold as the room fills up. Juniper and mint come first, bright and sharp, then settle into dry, quiet woods.
- **Good to know:** Fresh and woody. Light. For work drinks and early dinners.

**Saddle & Smoke**

- **Opening line:** Warm leather, good company.
- **Description:** Dinner is over and nobody wants to leave. Soft leather and tobacco leaf, with a thin trail of smoke behind them.
- **Good to know:** Warm and smoky. Medium. For dinners and dates.

**Black Meridian**

- **Opening line:** For the last one to leave.
- **Description:** The streets are empty and the night is still on your coat. Oud, incense and black pepper, dark and slow.
- **Good to know:** Dark and rich. Strong. For late nights and cold weather.

"Good to know" is shown as three short rows: Scent, Strength and Good for.

**Notes**, shown as a short list with plain labels:

| | First, 6 pm | Heart, 9 pm | Base, 1 am |
| --- | --- | --- | --- |
| Cold Iron | Bergamot, juniper, mint | Geranium, black pepper | Vetiver, pale cedar |
| Saddle & Smoke | Bitter orange, cardamom | Leather, tobacco leaf | Birch smoke, tonka bean |
| Black Meridian | Black pepper, clove | Incense, black tea | Oud, amber resin |

Buttons say **Add a sample** and **Remove sample**.

These texts appear in the [perfume switcher](#perfume-switcher) and change with the bottle.

### Find your hour

| Part | New text |
| --- | --- |
| Heading | When will you wear it? |
| Slider label | Drag to choose a time |
| Result, Cold Iron | Fresh at the start of the evening, then soft and woody. |
| Result, Saddle & Smoke | Warm leather and tobacco, at their best around dinner. |
| Result, Black Meridian | Starts quietly and grows deeper as the night goes on. |

### The House

| Part | New text |
| --- | --- |
| Heading, and menu link | The House |
| Text | Halvard is an imagined perfume house with one simple idea. An evening has a beginning, a middle and an end. Your perfume should too. |
| The cap | Ridged metal, like the crown of a good watch. |
| The glass | Thick at the base, so it sits heavy in the hand. |
| The perfume | Only three. Each one has its own part of the night. |

### Samples

| Part | New text |
| --- | --- |
| Heading | Try it before you buy |
| Text | Perfume smells different on skin than on paper. Wear a 2 ml sample for one evening, then decide. |
| Step 1, 6 pm | Spray once on your wrist. Don't rub it. |
| Step 2, 9 pm | Smell it again. It will have changed. |
| Step 3, 1 am | Still love it? That's your perfume. |
| Form title | Choose your samples |
| Vial label | Add sample, then Added |
| No sample chosen | Choose at least one sample. |
| Email missing or wrong | Enter an email address, like name@example.com. |
| After ordering | Thank you. Halvard is a concept project, so no order was sent. |

### Footer and browser

| Part | New text |
| --- | --- |
| Footer note | Halvard is a concept project. The perfumes and prices are fictional. |
| Page title | Halvard: evening perfume for men |
| Page description | Three evening perfumes for men: fresh, warm and dark. See how each one changes from 6 pm to 1 am, then choose your samples. |

### What we learned from real perfume sites

Used for structure and tone only. All Halvard text is original.

| Brand | What it does | How Halvard uses it |
| --- | --- | --- |
| [Byredo, Gypsy Water](https://www.byredo.com/eu_en/p/gypsy-water-eau-de-parfum) | Description, short "Good to know" facts, then top, heart and base notes | Same order, with simpler words |
| [Diptyque, Orphéon](https://us.diptyqueparis.com/en-us/products/eau-de-parfum-orpheon-orphp75c) | Ties a perfume to a place and a mood | Each perfume gets one small evening scene |
| [D.S. & Durga](https://www.dsanddurga.com/) | Sums up a perfume in a few words | One opening line for each perfume |
| [Le Labo, Santal 33](https://www.lelabofragrances.com/santal-33.html) | Uses very little text | Descriptions stay at two sentences |
| [Aesop, Hwyl](https://www.aesop.com/au/p/fragrance/woody/hwyl-eau-de-parfum/) | Explains how the scent changes as it is worn | Supports the hours idea |
| [Creed](https://creedboutique.com/) | Offers a fragrance finder and sample sets | Supports "Find your hour" and the sample box |

Byredo, Le Labo, Creed and D.S. & Durga pages were read directly, though parts of the Creed and Byredo home pages were cut off. Diptyque's and Aesop's product pages blocked direct reading, so those rows rely on search summaries. Frederic Malle's site was blocked and isn't used.

## Step 2: perfumes and "Find your hour"

- [x] **Build the perfume switcher.** It replaces the accordion and is the main interactive moment of the site. See [Perfume switcher](#perfume-switcher).
- [x] **Connect the story.** Each "Strongest now" link opens that perfume in the switcher.
- [x] **Rebuild "Find your hour".** The slider changes the sky, the liquid level and the recommended bottle together.
- [x] **Replace the flat grey background** with a dusk-to-midnight gradient.
- [x] **Test and compare.** Check fast repeated switching, keyboard, touch, reduced motion and the version without 3D.

### Perfume switcher

One full-screen stage with one 3D bottle. Choosing a perfume drains the bottle, changes its look and refills it with the new colour, while the whole scene and its text change too.

**What each perfume looks like**

| | Cold Iron | Saddle & Smoke | Black Meridian |
| --- | --- | --- | --- |
| Mood | Cool, clean, sharp | Warm, smoky, close | Dark, rich, quiet |
| Background | Vetiver green `#17352C` | Cognac `#6E3318` | Black `#09090A` |
| Liquid | Pale green-gold | Glowing amber | Deep garnet red |
| Glass | Clear | Light warm tint | Smoked grey |
| Cap | Brushed steel | Aged brass | Black metal with a brass ring |
| Light | Cool and crisp | Low and golden | One narrow edge light |
| Floating ingredients | Citrus peel, peppercorns | Tobacco leaves | Resin drops, peppercorns |

The bottle shape stays the same, so the three read as one collection. Black Meridian moves from amber to garnet because its current colour is too close to Saddle & Smoke. The new liquid colours also apply to the sample vials. Final shades are chosen on screen.

**What changes with the bottle:** name, opening line, description, "Good to know" facts, notes, price, label on the bottle and the sample button.

**The switch, about 1.4 seconds**

| Time | Motion |
| --- | --- |
| 0 to 0.3 s | Old text fades out and the liquid drains |
| 0.2 to 0.9 s | The bottle makes one slow turn, and the new background flows down like liquid |
| 0.5 to 0.7 s | Cap, glass and label change while the bottle faces away |
| 0.7 to 1.3 s | The new colour fills up with a soft slosh, and new ingredients drift in |
| 0.9 to 1.4 s | The new name and text appear line by line |

**Controls**

- Desktop: the three perfume names, previous and next arrows, and the left and right arrow keys
- Mobile: swipe sideways, or tap a name. Vertical scrolling always works as normal.
- A thin line and "1 / 3" show the current perfume
- Nothing plays automatically and scrolling is never locked
- Choosing another perfume mid-switch goes straight to the latest choice

**How it is built**

- One list in the code holds each perfume's colours, materials, ingredients and text, so a fourth perfume can be added later
- The hero's 3D stage stays on screen after the story and becomes the switcher, so nothing is loaded twice
- All three looks are prepared in the background, so the first switch doesn't freeze
- With reduced motion, the looks change at once. Without 3D, a still image of each bottle is shown.
- The new perfume name is announced to screen readers

**Why three and not four:** each perfume matches one hour of the story. A fourth would need its own hour, scent, text and ingredients, and would make the choice slower.

**Done when**

- Each perfume can be recognised from the bottle alone, without reading its name
- Bottle, background, text and sample button always match, even after fast repeated switching
- Switching stays close to 60 frames per second on this computer, with no freeze over 100 ms
- Everything works by keyboard and at 390 px wide

## Step 3: samples and footer

- [x] **Present the samples as an open gift box with realistic vials.** The lid opens as the box comes into view. Choosing a sample fills its vial and closes the cap.
- [x] **On mobile, put the vials before the instructions**
- [x] **Add a short "The House" section,** clearly written for a fictional brand, with three close-ups rendered from the 3D bottle
- [x] **Refine the footer and keep the large wordmark.** It fills with amber when it comes into view.
- [x] **Test and compare.** Ten screen sizes from 320 to 2560 px wide, plus keyboard, touch, reduced motion and the version without 3D.

**Result**

| Measure | Desktop | Mobile |
| --- | --- | --- |
| Performance score | 100 | 78 |
| Accessibility score | 100 | 100 |
| Page size on first load | 359 KB | 359 KB |

The new images load only when the visitor scrolls near them.

## Step 4: final motion

- [x] Hero opening: light sweeps across the glass, then the wordmark and text appear (about 2 s). Scrolling skips it.
- [x] Scroll: slow camera push-in, with close-ups of the cap, label and liquid. On phones the camera moves in less, so the bottle stays clear of the text.
- [x] The story's bottle moves smoothly into the perfume switcher (done in step 2)
- [x] Hover: light follows the pointer across the glass
- [x] Fix the label where the liquid line crosses it at 9 pm, and where a reflection washes it out mid-turn
- [x] Keep the opening text clear of the bottle on small phones and on phones held sideways
- [x] Test and compare

**Timing:** 0.2 to 0.3 s for controls, 0.8 to 1.2 s for reveals, about 1.4 s for a perfume switch, with one shared easing curve and no bouncing.

**Result**

| Measure | Desktop | Mobile |
| --- | --- | --- |
| Performance score | 100 | 99 |
| Accessibility score | 100 | 100 |
| Page size on first load | 362 KB | 362 KB |

The mobile score rose from 78 mainly because the 3D setup now waits until the opening has played. The work is still there: with the processor slowed down four times, its longest pause is about 0.2 s, and the live bottle appears after about 4 s. Until then the still bottle is shown.

## Added after the plan

- [x] **Your name on the bottle.** A name typed in the perfume switcher is printed on all three 3D labels.
- [x] **Case study.** "How it was made", on its own page, linked from The House and the footer.
- [x] **Moving preview in the README**
- [x] **Menu always on screen**

## Rules for every step

- Keep the `prefers-reduced-motion` support and the version without 3D working
- Keep the accessibility score at 100
- Check at 1440 px and 390 px wide
- Get approval before starting the next step
- Commit or push only when asked

## Not checked yet

- Real phones and Safari
- Screen readers
