# Minsk Under Glass

Two winter evenings. One city. An interactive Christmas snow globe for Day 3 of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/3/).

[Open the globe](https://olgaiv39.github.io/advent-of-slop-03-snow-globe/)

![Victory Square inside the finished snow globe](public/preview.png)

## The miniatures

| Victory Square | Nyamiha riverfront | Upper Town |
| --- | --- | --- |
| ![Victory Square](docs/screenshots/victory.jpg) | ![Nyamiha riverfront](docs/screenshots/nyamiha.jpg) | ![Upper Town](docs/screenshots/upper.jpg) |

## Controls

Tap the glass or use **Shake gently** to stir the snow. Drag horizontally to turn the miniature, and release a brisk drag to shake it. Scroll, pinch or use the zoom buttons to inspect the model. The keyboard supports Space, the horizontal arrow keys, plus, minus and Home on the globe. Use the interface toggle for an unobstructed view, and Escape to bring the controls back.

Choose Victory Square or Nyamiha, and Blue Hour, Evening or Midnight. Nyamiha has riverfront and Upper Town viewpoints. The brass winding key enables the original music box. The Postcard dialog exports a clean image or a personalised card at 2400 × 1800 pixels. Names and greetings stay in the browser.

The interface supports English, Belarusian and Russian. Language choices persist locally and can be set with `?lang=en`, `?lang=be` or `?lang=ru`.

## Architectural references

- **Victory Square.** The compressed model looks along the Independence Avenue axis, with the tall granite column, the Order of Victory, the sculptural plinth and the Eternal Flame inside the traffic island. Curved residential blocks frame the avenue. The roof lettering reads **ПОДВИГ НАРОДА** to the left of the monument and **БЕССМЕРТЕН** to the right. [Photograph showing both rooftop inscriptions](https://commons.wikimedia.org/wiki/File:Victory_Monument_in_Minsk_2007-03-03.jpg) · [Evening street-level views](https://engineerontour.com/pictures-of-minsk-stalinist-arhitecture/). [OpenStreetMap area](https://www.openstreetmap.org/#map=17/53.9087/27.5743) · [OSM-derived monument footprint](https://mapcarta.com/W346312697) · [Wikimedia monument gallery](https://commons.wikimedia.org/wiki/Category:Victory_Monument,_Minsk) · [Street-level avenue photograph](https://commons.wikimedia.org/wiki/File:Independence_Avenue_crossing_Victory_square_in_Minsk_-_2_-_2014_AD.jpg) · [Victory Square panorama](https://www.360cities.net/fr/image/panorama-minsk-victory-square1?pano_detail=true&portfolio_view=false)
- **Nyamiha.** The modern view looks across the Svislach towards the Pobediteley Avenue corridor. Royal Plaza is south of the Galleria and DoubleTree complex. The low Sports Palace sits farther north. A second angle looks toward elevated Upper Town and its white, twin-towered Holy Spirit Cathedral. [OpenStreetMap river bend](https://www.openstreetmap.org/#map=16/53.9094/27.5489) · [OSM-derived Royal Plaza footprint](https://mapcarta.com/W25387307) · [Sports Palace architectural record](https://www.sosbrutalism.org/cms/18861664) · [DoubleTree height and profile](https://www.skyscrapercenter.com/building/rembrandt-tower/28966) · [Royal Plaza façade project](https://kgcgroup.com/home/projects/royal-plaza/) · [Galleria and DoubleTree project](https://rencons.com/blog/portfolio/%D0%93%D0%B0%D0%BB%D0%B5%D1%80%D0%B8%D1%8F-%D0%BC%D0%B8%D0%BD%D1%81%D0%BA/) · [Svislach embankment photograph](https://commons.wikimedia.org/wiki/File:Svisloch_river_and_an_embankment_in_Minsk_-_1_-_2014_AD.JPG) · [Upper Town photograph](https://commons.wikimedia.org/wiki/File:Svislach_and_upper_town_in_Minsk.jpg) · [Cathedral photographs](https://commons.wikimedia.org/wiki/Category:Cathedral_of_Holy_Spirit_in_Minsk)

- **Khlusov Bridge.** The Upper Town miniature follows the modern reinforced-concrete arch across the Svislach towards Trinity Suburb, west of the cathedral. Its six lanes and two sidewalks follow the mapped road geometry. The bridge and its reflections are drawn in the same scene used for postcard exports. [Western carriageway](https://www.openstreetmap.org/way/38573774) · [Eastern carriageway](https://www.openstreetmap.org/way/25379425) · [View from the embankment](https://ruinsandmore.com/photos/bridges) · [Bridge on Bahdanoviča Street photograph](https://commons.wikimedia.org/wiki/File:Bridge_%E2%80%94_Bahdanovi%C4%8Da_street_(Minsk).jpg) · [Local architectural history](https://citydog.io/post/masty-mienska/)

## Artwork and implementation

The original miniature plates, empty workshop and walnut stand were made with the built-in ImageGen tool and are served locally as WebP files in `public/art/`. Reference photographs informed the compositions. The runtime art is original. The hand-compressed vignettes are designed for a small ornament at a limited viewing angle.

Canvas 2D composites the room, city plates, shaped glass highlights, traffic and reflections. Turning uses separate depth motion for the skyline and the foreground. Individual Cyrillic vector letters have metal mountings and are drawn into the same architectural layer as the curved roofs, including in postcard exports. The three lighting states grade the architecture and also control independent window, lamp, water and glass effects. The fluid-style snow model has spherical walls, a floor, damping, turbulence, and resting particles. Motion and canvas resolution adapt to the device and browser preferences. Audio uses browser-synthesised original notes and mechanical ticks.

Developed in OpenAI Codex with GPT-6, with the original miniature artwork generated using OpenAI ImageGen. This refinement draws the rooftop lettering and architectural details in code. The harness did not expose a total token count.


## Build and verification

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

With Playwright available, serve the built site and run `node tests/browser.cjs <site URL>`. Set `MINSK_CAPTURE=1` for screenshots and print-size export examples.
