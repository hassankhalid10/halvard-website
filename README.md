# Halvard

A landing page for a fictional perfume house, built around a live 3D glass bottle. As you scroll from 6 pm to 1 am the bottle drains, showing how a perfume changes through an evening. It then refills as each of the three perfumes.

![A visit to Halvard: light sweeps across a glass bottle, it drains from 6 pm to 1 am, then refills as each perfume with the name Hassan printed on it](docs/demo.webp)

> **Concept project.** The brand, perfumes and prices are fictional. The order form checks what you type but sends nothing.

Plain HTML, CSS and JavaScript with [Three.js](https://threejs.org/). There is nothing to install or build, and the page makes no requests to other servers.

## Run it

```bash
git clone https://github.com/hassankhalid10/halvard-website.git
```

Open the `halvard-website` folder and double-click `index.html`. Everything works this way, including the 3D bottle, and without internet.

To use a local server instead, run one of these inside the folder:

| Tool | Command | Then open |
| --- | --- | --- |
| Python | `python -m http.server 8000` | <http://localhost:8000> |
| Node.js | `npx serve` | The address it prints |

## What's on the page

| Section | What it does |
| --- | --- |
| **Opening** | Light sweeps across a dark bottle and the name spreads out from behind it. Scrolling skips it. |
| **Story** | Three scenes, at 6 pm, 9 pm and 1 am. The liquid drains and sloshes, ingredients drift past, and the camera moves in on the cap, the label and the last of the perfume. |
| **Perfumes** | One bottle, three perfumes. Choosing one drains the bottle, turns it and refills it with a new colour, cap, glass and label. Works with tabs, arrows, arrow keys and swipes. |
| **Your name on the bottle** | Type a name and it is printed on the 3D label of all three perfumes. It is not saved or sent. |
| **Find your hour** | Drag a slider through the night. The sky darkens, the bottle empties and the page recommends a perfume. |
| **The House** | The idea behind the brand, with close-ups of the cap, glass and perfume. |
| **Samples** | A gift box opens to show three vials. Choosing one fills it and closes its cap. The total and every sample button on the page stay in step. |
| **How it was made** | A case study on its own page, `making.html`: the idea, how it works, and the results. |

Also built in:

- **Fast start.** A still image of the bottle shows first. The 3D scene prepares in the background and fades in over it.
- **Works without 3D.** If WebGL is missing or a 3D file fails to load, a still picture of the bottle drains from hour to hour instead, with the same text.
- **Accessible.** It has keyboard controls, visible focus, a skip link and announced results, and it follows the "reduce motion" system setting.
- **Responsive.** Layouts go down to 320 px wide, and cover phones held sideways.

## Documentation

| Document | Read it to |
| --- | --- |
| [Customising](docs/CUSTOMISING.md) | Change texts, prices, colours, perfumes or the 3D scene |
| [Architecture](docs/ARCHITECTURE.md) | Understand how the page and the 3D scene work before changing the code |
| [Redesign plan](docs/PLAN.md) | See the design decisions, the writing rules and the results of each step |

## Project structure

```text
halvard-website/
├── index.html     The site: all the markup, and the texts of the story
├── making.html    The case study, "How it was made"
├── css/           base.css for shared styles, then one file per section or page
├── js/
│   ├── perfumes.js    Names, texts and colours of the three perfumes
│   ├── story.js       Scrolling story, and the version without 3D
│   ├── scene/         The 3D scene
│   └── ...            One file per section or behaviour
├── images/        Stills of the bottle and vials, close-ups and the favicon
├── fonts/         Marcellus and Instrument Sans, with their licences
├── vendor/        Three.js r170, with its licence
├── docs/          Guides, the redesign plan and the preview above
└── LICENSE       MIT licence
```

[Architecture](docs/ARCHITECTURE.md#files) describes every script.

## Performance and testing

Lighthouse scores, measured on a local server in January 2027:

| | Desktop | Mobile (simulated) |
| --- | --- | --- |
| Performance | 100 | 97 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| First load | 369 KB | 369 KB |

The site was tested in Chrome at widths from 320 to 2560 px. It uses standard features of current Edge, Firefox and Safari, but **has not been tested** in those browsers, on real phones or with a screen reader.

## Publishing

Any static host works: upload the folder as it is. For GitHub Pages, open **Settings → Pages** in the repository, choose **Deploy from a branch**, then select `main` and `/ (root)`.

To turn this into a real shop, first follow [Before using it for a real shop](docs/CUSTOMISING.md#before-using-it-for-a-real-shop).

## Licence

© 2026 Hassan Khalid. The code, texts and images of this project are available under the [MIT licence](LICENSE). Three.js and the fonts keep their own licences, listed below.

## Credits

- [Three.js](https://threejs.org/), [MIT licence](vendor/three-LICENSE.txt)
- Marcellus, [SIL Open Font License 1.1](fonts/marcellus-LICENSE.txt)
- Instrument Sans, [SIL Open Font License 1.1](fonts/instrument-sans-LICENSE.txt)
