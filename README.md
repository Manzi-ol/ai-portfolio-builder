# AI Portfolio Builder

> Project #95 - [Manzi's 100 GitHub Projects Roadmap](https://github.com/Manzi-ol)

Fill in a short form and see a polished portfolio page update live. Choose a
template and color theme, save to localStorage, and export or import the whole
profile as JSON. Copy suggestions are deterministic and work fully offline.
If `OPENAI_API_KEY` is set, an optional server route can enrich the bio.

## Features

- Form for name, role, bio, skills, projects and links
- Live preview with three templates and three color themes
- Validation with inline, human-readable errors
- Deterministic tagline and bio suggestions (no network)
- JSON export and import with validation
- localStorage autosave and a reset button
- Optional OpenAI enrichment behind `OPENAI_API_KEY`
- Responsive two-column editor that stacks on mobile

## How it works

`lib/portfolio.mjs` is the whole domain layer: `validateProfile` normalizes
strings, splits comma or newline lists, checks URL schemes and lengths, and
returns a profile or a map of errors. `slugify` builds a stable slug from the
name. `suggestCopy` composes a tagline, a short bio and a project blurb from the
role, top skills and first project using fixed templates, so the same input
always yields the same suggestion. Export writes a versioned JSON document;
import parses it, validates it, and reports field errors instead of throwing.
The preview is a React component driven entirely by the validated profile.

OpenAI is never required. Without a key the `/api/enrich` route returns 503 and
the UI keeps the local suggestion.

## Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Test and build

```bash
npm test
npm run build
```

## Layout

| File | Purpose |
|------|---------|
| `app/page.js` | Builder form and live preview |
| `app/api/enrich/route.js` | Optional OpenAI enrichment |
| `app/globals.css` | Templates, themes and responsive layout |
| `lib/portfolio.mjs` | Validation, slug, suggestions, import/export |
| `tests/portfolio.test.mjs` | Logic tests |

## Environment

| Variable | Purpose |
|----------|---------|
| `OPENAI_API_KEY` | Enables the optional enrichment route |
| `OPENAI_MODEL` | Model name, defaults to `gpt-4o-mini` |

## Roadmap

Project #95 of [Manzi's 100 Projects](https://github.com/Manzi-ol) - Phase 5: Flagship.

## Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Manzi-ol/ai-portfolio-builder)

The repo ships a `render.yaml` blueprint, a `Procfile`, and a `Dockerfile`, so it can run on any container host:

```bash
docker build -t ai-portfolio-builder .
docker run -p 3000:3000 -e PORT=3000 ai-portfolio-builder
```

Static hosting: https://manzi-ol.github.io/
