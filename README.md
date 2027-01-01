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

- [Landmarks, architectural references and illustration techniques](docs/architecture.md)

## How it was made

Developed in OpenAI Codex with GPT-6, with the original miniature artwork generated using OpenAI ImageGen. This refinement draws the rooftop lettering and architectural details in code. The harness did not expose a total token count.

## Build and verification

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

With Playwright available, serve the built site and run `node tests/browser.cjs <site URL>`. Set `MINSK_CAPTURE=1` for screenshots and print-size export examples.

## Docker

Run `docker compose up --build` to serve the production build locally. See the [Docker guide](docs/docker.md) for the port, development and validation commands.

The scene keeps its room, glass interior, miniature, front snow and reflection order.
Geometry and glass drawing are separate from asset ownership. An asset decode is shared
by view changes and postcard exports and can be retried after rejection. A postcard
captures snow positions when the export starts, including when a plate is still loading.
