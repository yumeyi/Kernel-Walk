# Lesson templates

Copy one folder to `src/lessons/<chapter-id>/<lesson-id>/`, then rename ids and fill in.

| Template       | Use for                   | Has                                                                    |
| -------------- | ------------------------- | ---------------------------------------------------------------------- |
| `trace/`       | Batch `sim`, `step`       | `simulate(input) → Trace`, Player, CodePanel, `useLessonParam` presets |
| `interactive/` | Event/action-driven `sim` | `buildActionTrace(actions) → Trace` (interleaving, alloc/free, etc.)   |
| `static/`      | `explorer`, `calc`        | pure compute/model, no Player, `useLessonParam` presets                |

Checklist (enforced by `src/lessons/registry.test.ts`): `meta.ts` (with non-empty `tags` and
`references`, and `order` matching `catalog.ts`), `Lesson.tsx`, `content.en.mdx`,
`content.zh-TW.mdx` (matching `##` heading counts), `presets.ts` (≥ 2 presets), `quiz.ts` (2–5
questions), and `engine.test.ts` unless the type is `explorer`.
Use `order` values spaced by 10 so lessons can be inserted later. Templates are excluded from the
registry.
