# Minsk Under Glass

An interactive Christmas snow globe with two miniature views of Minsk, built for Day 3, “Snow Globe,” of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/3/).

- `src/main.ts` owns the interface, localisation, and postcard export. The Canvas scene lives in `src/globe.ts`. Preserve the original miniature plates in `public/art/` and their independent scene layers.
- Keep the title, description, and Open Graph tags in `index.html`, along with `<advent-badge day="3" name="Snow Globe"></advent-badge>` and the script that loads `src/badge.ts`.
- Preserve the badge’s links to the Advent calendar and day, plus its share and copy-link actions.
- Use a 1200 × 630 screenshot of the finished application for `public/preview.png`. Record artwork, audio and reference provenance, plus model, agent and available token information in `README.md`.
- Load production files through relative paths. The site runs entirely in the browser under the repository path, with no server, external font dependency, or API keys.

## Build and check

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm test
```

The build typechecks and writes to `dist/`. Run it before pushing. Use Chromium and `tests/browser.cjs` to check the scenes, mobile layouts and postcard downloads.

## Publish

[GitHub Pages](https://olgaiv39.github.io/advent-of-slop-03-snow-globe/) uses GitHub Actions. Keep `.github/workflows/pages.yml`, which publishes pushes to `main`. On a new copy of the repository, select GitHub Actions under Settings → Pages before publishing. If a publish failed before Pages was enabled, rerun the failed job.

The calendar accepts public repositories owned by participants. The project owner submits the live page and repository on the Advent day page.

## Review and publication

Open one focused pull request from the task branch. Run the build and the checks listed in [development](docs/development.md). Keep QA captures in Actions artifacts. Use the existing task branch for fixes and validation.

The repository owner reviews, merges and decides whether to remove branches. GitHub Pages builds and verifies releases from main through `.github/workflows/pages.yml`.
