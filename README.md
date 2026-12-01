<div align="center">

<img src="public/favicon.svg" alt="" width="72" height="72" />

# Kernel Walk

**See operating systems work — step by step, with the code highlighted as it runs.**

**English** · [繁體中文](README.zh-TW.md)

[![CI](https://github.com/yumeyi/Kernel-Walk/actions/workflows/ci.yml/badge.svg)](https://github.com/yumeyi/Kernel-Walk/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey.svg)](LICENSE-CONTENT)
![Lessons: 152](https://img.shields.io/badge/lessons-152-brightgreen.svg)
![Languages: EN · 繁中](https://img.shields.io/badge/lang-EN%20%C2%B7%20%E7%B9%81%E4%B8%AD-orange.svg)

**[Open the site →](https://yumeyi.github.io/Kernel-Walk/)**

</div>

---

## Contents

1. [About](#about)
2. [Features](#features)
3. [Curriculum](#curriculum)
4. [Lesson types](#lesson-types)
5. [System in Motion](#system-in-motion)
6. [Using the site](#using-the-site)
7. [Getting started](#getting-started)
8. [Project structure](#project-structure)
9. [Architecture](#architecture)
10. [Contributing](#contributing)
11. [License](#license)

---

## About

Kernel Walk is a free, bilingual (English / 繁體中文) website for learning operating-system concepts.
Every lesson is an interactive model: change the input, play it step by step, and watch the matching lines of C,
assembly or pseudocode light up in sync. Simulations follow textbook semantics and are checked against
classic textbook values by unit tests.

## Features

|     | Feature                                                      |
| --- | ------------------------------------------------------------ |
| 🧪  | **152 interactive lessons** across 8 parts and 22 chapters   |
| ⏯️  | Step-by-step playback with synchronized code highlighting    |
| ✏️  | Custom inputs plus one-click classic presets and edge cases  |
| 🔮  | "Predict, then see" prompts and quizzes with try-it links    |
| 🗺️  | Course map, learning path, glossary and progress tracking    |
| 🖥️  | _System in Motion_: everyday operations traced end to end    |
| 🌐  | Full English and Traditional Chinese, switchable on any page |
| ♿  | Keyboard control, screen-reader narration, WCAG AA contrast  |
| 🌗  | Light/dark themes, mobile layout, reduced-motion support     |
| 🔒  | Static site: no account, no backend, no tracking             |

## Curriculum

Lessons are ordered by how the concepts depend on each other: hardware and protection first, then virtualizing the
CPU and memory, concurrency, persistence, and finally cross-cutting topics.

| Part                                        | Chapters                                                                               | Lessons |
| ------------------------------------------- | -------------------------------------------------------------------------------------- | :-----: |
| I · Foundations                             | 1 OS Overview · 2 Hardware Foundations · 3 Protection & System Calls · 4 Kernel Design |   17    |
| II · Process Management                     | 5 Processes · 6 Interprocess Communication · 7 Threads · 8 CPU Scheduling              |   30    |
| III · Concurrency                           | 9 Synchronization Fundamentals · 10 Classic Synchronization Problems · 11 Deadlocks    |   21    |
| IV · Memory Management                      | 12 Main Memory Basics · 13 Paging & Segmentation · 14 Virtual Memory                   |   25    |
| V · Storage & I/O                           | 15 Storage Devices · 16 Device I/O                                                     |   13    |
| VI · File Systems                           | 17 Files and Directories · 18 Inside a File System                                     |   20    |
| VII · Protection & Security                 | 19 Protection · 20 Security                                                            |   13    |
| VIII · Virtualization & Distributed Systems | 21 Virtual Machines · 22 Distributed Systems                                           |   13    |
|                                             | **Total**                                                                              | **152** |

The full lesson catalog is in [docs/CURRICULUM.md](docs/CURRICULUM.md).

## Lesson types

| Type     | Count | What you do                                                      | Example                              |
| -------- | :---: | ---------------------------------------------------------------- | ------------------------------------ |
| **Sim**  |  85   | Enter your own input, then play the resulting trace with metrics | CPU scheduler (FCFS, SJF, RR, MLFQ…) |
| **Step** |  23   | Walk through a fixed procedure stage by stage                    | Interrupts, traps and exceptions     |
| **Exp**  |  32   | Click parts of a diagram to explore how they relate              | Threads vs. processes                |
| **Calc** |  12   | Move sliders and watch a formula update live                     | Effective access time with paging    |

Every lesson also has explanatory prose, an "On real systems" section that names concrete kernel versions, and a short
quiz. Simulators (and some other lessons) list the exact rules their model follows (tie-breaking, event order,
simplifications) in a "Conventions" tab next to the stage, and each "Try this" box in the prose has a button that jumps
back up to the simulator.

## System in Motion

A separate page (`#/<lang>/system`) traces nine everyday operations through user space, the kernel and the hardware,
linking each step back to the lesson that explains it. A detailed view shows registers, page-table entries, the TLB and
caches.

| Scenario                |
| ----------------------- |
| Booting the machine     |
| Running a program       |
| A key press             |
| Reading a file          |
| A memory access         |
| A timer interrupt       |
| Lock contention         |
| A network packet        |
| A VM versus a container |

## Using the site

**Online:** <https://yumeyi.github.io/Kernel-Walk/> — no installation needed. Progress is stored only in your
browser (`localStorage`).

Keyboard shortcuts (the step keys work while a simulator is on screen):

| Key                            | Action                         |
| ------------------------------ | ------------------------------ |
| <kbd>Space</kbd>               | Play / pause                   |
| <kbd>←</kbd> <kbd>→</kbd>      | Previous / next step           |
| <kbd>Home</kbd> <kbd>End</kbd> | First / last step              |
| <kbd>[</kbd> <kbd>]</kbd>      | Previous / next timeline event |
| <kbd>R</kbd>                   | Reset                          |
| <kbd>P</kbd> <kbd>N</kbd>      | Previous / next lesson         |
| <kbd>L</kbd>                   | Switch language                |
| <kbd>T</kbd>                   | Switch theme                   |
| <kbd>Ctrl/⌘</kbd>+<kbd>K</kbd> | Quick jump to a lesson         |

Links keep the selected preset and mode in the URL, so a shared link opens exactly the same setup.

## Getting started

**Requirements:** Node.js ≥ 22 and npm. `gcc` is optional (only for `check:c`).

```bash
git clone https://github.com/yumeyi/Kernel-Walk.git
cd Kernel-Walk
npm install
npm run dev            # http://localhost:5173
```

| Command                                           | Purpose                                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`                                     | Development server                                                                                     |
| `npm run build`                                   | Type-check and production build into `dist/`                                                           |
| `npm run preview`                                 | Serve the production build                                                                             |
| `npm run test`                                    | Unit, component and integrity tests (Vitest)                                                           |
| `npm run test:e2e`                                | Playwright smoke tests, axe accessibility sweep and layout checks (no stray scrollbars, SVG text fits) |
| `npm run visual -- <base-ref> [chapter/lesson …]` | Step-by-step screenshot diff of changed lessons against a base commit                                  |
| `npm run lint`                                    | ESLint, Prettier and C snippet checks                                                                  |
| `npm run format`                                  | Auto-format with Prettier                                                                              |
| `npm run check:i18n`                              | Bilingual string parity and lesson integrity                                                           |
| `npm run check:c`                                 | Compile-check C examples with `gcc -Wall -Wextra -Werror`                                              |

To reach the dev server from another device on your network, run `npx vite --host 0.0.0.0`.

## Project structure

```text
Kernel-Walk/
├── src/
│   ├── app/          # Pages, routing, home, course map, glossary, learning path, progress
│   ├── components/   # Shared UI: Player, Workbench, CodePanel, GanttChart, LineChart, Quiz…
│   ├── engine/       # Trace types, action-log reducer, seeded RNG, freeze helpers
│   ├── i18n/         # UI messages (en / zh-TW) and glossary
│   ├── lessons/      # One folder per lesson: <chapter-id>/<lesson-id>/ (+ _templates/)
│   ├── system/       # System in Motion engine and scenarios
│   └── styles/       # Design tokens (CSS variables) and global styles
├── e2e/              # Playwright tests
├── e2e-visual/       # Step-by-step screenshots for `npm run visual`
├── scripts/          # C snippet check, visual diff, mobile text report, Open Graph image
├── docs/             # Architecture, curriculum and content guides
└── public/           # Static assets (favicon, Open Graph image)
```

A lesson folder contains `meta.ts`, `Lesson.tsx`, `engine.ts` + tests, `code.ts`, `strings.ts`, `presets.ts`,
`quiz.ts`, `content.{en,zh-TW}.mdx` and, for the model's rules, `conventions.{en,zh-TW}.mdx`. Lessons are discovered automatically — no framework file needs editing.

## Architecture

```text
input ─► Engine (pure function) ─► Trace = Step[] ─► Player (playback) ─► View (SVG + panels)
                                      │
                                      └─ each step: { state snapshot, narration, code marks }
```

- **Engine** — deterministic, framework-free TypeScript; never throws on any input the UI allows.
- **Trace** — immutable snapshots, one per step, with narration keys and the code lines to highlight.
- **Player** — one shared component for play / pause / step / scrub / speed across all lessons.
- **View** — renders the current step only; no algorithm logic lives in components.

**Stack:** TypeScript 5.8 · React 18 · Vite 6 · React Router 7 · Tailwind CSS 3 · MDX 3 · Vitest 4 ·
Playwright 1.60 · GitHub Actions → GitHub Pages. Runtime dependencies are only `react`, `react-dom` and
`react-router-dom`; fonts are self-hosted, so the site makes no third-party requests.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Contributing

Issues and pull requests are welcome. Please read these first (the `docs/` guides are written in Traditional Chinese):

| Document                                         | Covers                                               |
| ------------------------------------------------ | ---------------------------------------------------- |
| [CONTRIBUTING.md](CONTRIBUTING.md)               | Workflow, commands, how to add a lesson              |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)     | Architecture, shared components, Definition of Done  |
| [docs/CURRICULUM.md](docs/CURRICULUM.md)         | Full lesson catalog                                  |
| [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)   | Writing lessons, presets, quizzes; originality rules |
| [docs/CONTENT_REVIEW.md](docs/CONTENT_REVIEW.md) | Accuracy pitfalls and textbook values                |

Before submitting: `npm run lint && npm run test && npm run build` must pass, plus `npm run test:e2e` for UI changes.
Commits follow [Conventional Commits](https://www.conventionalcommits.org/) with the chapter id as scope, e.g.
`feat(cpu-scheduling): …`. All contributed text, code and diagrams must be original.

## License

This repository uses two licenses:

| Scope                                                                                                                                                                             | License                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Source code                                                                                                                                                                       | [MIT](LICENSE)                                          |
| Educational content — lesson prose and conventions, quizzes, lesson strings, explorer models, metadata and presets, System in Motion strings, glossary, `docs/`, original artwork | [CC BY 4.0](LICENSE-CONTENT)                            |
| Bundled libraries                                                                                                                                                                 | MIT (listed in `THIRD_PARTY_LICENSES.txt` in the build) |
| Fonts — Inter, JetBrains Mono, Noto Sans TC                                                                                                                                       | SIL Open Font License 1.1                               |

You may reuse and adapt the content, including commercially, if you credit **Kernel Walk** and link to
<https://github.com/yumeyi/Kernel-Walk>. The file-by-file scope is in [NOTICE](NOTICE).

Concepts and classic numeric examples are explained in our own words and cite their sources (e.g. _Operating System
Concepts_, _OSTEP_, Linux documentation) in each lesson's references.
