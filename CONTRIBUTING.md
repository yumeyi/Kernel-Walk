# Contributing to Kernel Walk

Interactive, bilingual (English / 繁體中文) website for learning operating-system concepts. Every concept is shown as a step-by-step simulation with the implementing code highlighted in sync.

This file is the short entry point. The authoritative rules live in `docs/` (written in Traditional Chinese):

| Read when you…                         | Document                                         |
| -------------------------------------- | ------------------------------------------------ |
| change code, components or a lesson UI | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)     |
| write lesson prose, presets or quizzes | [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)   |
| write or test a simulation's content   | [docs/CONTENT_REVIEW.md](docs/CONTENT_REVIEW.md) |
| add, move or renumber lessons          | [docs/CURRICULUM.md](docs/CURRICULUM.md)         |

Reference lessons (one per type, under `src/lessons/`): `sim` `cpu-scheduling/cpu-scheduler` (batch) and `synchronization/race-condition` (interactive action log), `step` `hardware/interrupts`, `explorer` `threads/thread-concept`, `calc` `virtual-memory/paging-performance`. Templates: `src/lessons/_templates/`.

## Stack & commands

TypeScript 5.8 (strict) · React 18 · Vite 6 · React Router 7 (hash router) · Tailwind CSS 3 + CSS-variable tokens · MDX 3 · Vitest 4 · Playwright 1.60 · ESLint 9 + Prettier · Node 22. Runtime dependencies are only `react`, `react-dom` and `react-router-dom`; prefer small hand-written components over new dependencies.

```bash
npm install
npm run dev          # local dev server (http://localhost:5173)
npm run build        # type-check + production build in dist/
npm run test         # vitest (engines + components + integrity checks)
npm run test:e2e     # playwright smoke, axe and layout tests (builds & previews on :4173)
npm run lint         # eslint + prettier + check-c.mjs (npm run format to fix)
npm run check:i18n   # message/strings parity + lesson integrity
npm run check:c      # gcc -std=gnu11 -Wall -Wextra -Werror -fsyntax-only on /* Compile: gcc ... */ snippets
npm run visual -- <base-ref> [chapter/lesson ...]   # step-by-step screenshot diff vs a base commit
```

Before opening a PR or committing: `npm run lint && npm run test && npm run build` must pass; also run `npm run test:e2e` when the UI changes. Site-wide guard tests (docs/ARCHITECTURE.md §10) cover every lesson automatically — fix the cause rather than adding an allow-list entry.

## Adding a lesson

Copy the matching template to `src/lessons/<chapter-id>/<lesson-id>/` and follow the per-lesson checklist in docs/ARCHITECTURE.md §6. The registry picks lessons up via `import.meta.glob`; never edit framework files to register one. A new chapter or part also needs entries in `src/lessons/parts.ts`, `src/lessons/catalog.ts`, `src/lessons/layers.ts` and docs/CURRICULUM.md.

## Licensing

- All prose, code and SVG diagrams must be original; facts and algorithms may be explained freely. Rules for example values, citations and CC BY-SA sources: docs/CONTENT_GUIDE.md §5.
- Source code is MIT (`LICENSE`, kept as the unmodified MIT text so GitHub detects it); educational content is CC BY 4.0 (`LICENSE-CONTENT`); `NOTICE` lists which files fall under each.
- Third-party code, fonts and icons must use a compatible license (MIT, BSD, Apache-2.0, ISC, OFL) and be credited where required. A dev dependency that copies its own code into `dist/` (CSS base styles, loader helpers) needs the same notice: add it to `BUNDLED_BUILD_PACKAGES` in `vite.config.ts` so it appears in `THIRD_PARTY_LICENSES.txt`.

## Code style & Git

- Functional React components with hooks and typed props interfaces; `PascalCase.tsx` for components, `camelCase.ts` otherwise, `kebab-case` lesson ids. Comments explain _why_, not _what_.
- Extract a lesson-local component into `src/components/` only once a second lesson needs it.
- `main` is always deployable. Branches `feat/<chapter-id>-<topic>`, `fix/<topic>`, `docs/<topic>`; Conventional Commits with the chapter id as scope (`fix(paging): ...`); one lesson or one shared component per commit.
- Never commit `node_modules/`, `dist/`, `.env*`, or editor/OS files.
