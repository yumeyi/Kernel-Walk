import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';

const mods = import.meta.glob<{ default: React.ComponentType }>([
  './*/*/Lesson.tsx',
  '!./_templates/**',
]);

const TEXTS = [
  '',
  '-1',
  '1e309',
  '99999999999999999999',
  'NaN',
  '1,'.repeat(3000),
  '__proto__',
  '😀',
  'a'.repeat(5000),
];
const failures: string[] = [];
let ctx = '';
if (typeof window !== 'undefined')
  window.addEventListener('error', (e) => {
    failures.push(
      `${ctx}: ${String(e.error?.message ?? e.message)
        .split('\n')[0]!
        .slice(0, 120)}`,
    );
    e.preventDefault();
  });

async function mount(load: () => Promise<{ default: React.ComponentType }>, search: string) {
  const Lesson = (await load()).default;
  const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
    initialEntries: [`/en/lessons/x${search}`],
  });
  return render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

// Literal `**` or backticks mean a data string bypassed <InlineCode>.
const BAD_TEXT = /\bNaN\b|-?Infinity|\bundefined\b|\[object|\bnull\b|\*\*|`/;
const BAD_ATTR =
  /\s(?:x|y|cx|cy|x1|x2|y1|y2|r|rx|ry|width|height|d|points|transform|viewBox|offset|stroke-dashoffset)="[^"]*(?:NaN|Infinity|undefined)[^"]*"|\s(?:width|height|r|rx|ry)="-\d/;
function scan(id: string, phase: string, c: HTMLElement) {
  const a = BAD_ATTR.exec(c.innerHTML);
  if (a) failures.push(`${id} [${phase}] BAD ATTR ${a[0].trim().slice(0, 100)}`);
  // Code listings legitimately contain words like "undefined symbol" or `M[domain][object]`.
  const copy = c.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('pre, code').forEach((n) => n.remove());
  const text = copy.textContent ?? '';
  const m = BAD_TEXT.exec(text);
  if (m) {
    failures.push(
      `${id} [${phase}] DISPLAYS "${m[0]}": …${text.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ')}…`,
    );
  }
}

function guard(name: string, fn: () => void) {
  ctx = name;
  try {
    fn();
  } catch (e) {
    failures.push(`${name}: ${(e as Error).message.split('\n')[0]!.slice(0, 120)}`);
    return false;
  }
  return true;
}

describe('lesson UI survives hostile interaction', () => {
  for (const [path, load] of Object.entries(mods)) {
    const id = path.replace(/^\.\//, '').replace(/\/Lesson\.tsx$/, '');
    it(
      id,
      async () => {
        vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => {
          const msg = a.map(String).join(' ');
          if (
            /NaN|Infinity|Maximum update depth|unique "key"|Invalid|negative|not a valid|non-finite/i.test(
              msg,
            ) &&
            !/scrollTo/.test(msg)
          )
            failures.push(`${ctx || id} CONSOLE: ${msg.replace(/\s+/g, ' ').slice(0, 160)}`);
        });
        for (const search of [
          '',
          '?preset=__proto__&mode=zzz&algo=zzz&method=zzz&scenario=zzz&k=-5&n=NaN&step=999999',
        ]) {
          let r;
          ctx = `${id} [mount ${search}]`;
          try {
            r = await mount(load, search);
          } catch (e) {
            failures.push(
              `${id} [mount ${search}]: ${(e as Error).message.split('\n')[0]!.slice(0, 120)}`,
            );
            cleanup();
            continue;
          }
          if (search === '') {
            const c = r.container;
            scan(id, 'pristine', c);
            // text-like inputs and textareas
            const fields = () => [
              ...c.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
                'input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea',
              ),
            ];
            for (let i = 0; i < fields().length; i++) {
              for (const v of TEXTS) {
                const el = fields()[i];
                if (!el) break;
                const label = el.getAttribute('aria-label') ?? el.id ?? `#${i}`;
                guard(`${id} input[${label}]=${v.slice(0, 10)}`, () => {
                  act(() => {
                    fireEvent.change(el, { target: { value: v } });
                  });
                  act(() => {
                    fireEvent.keyDown(el, { key: 'Enter' });
                  });
                  act(() => {
                    fireEvent.blur(el);
                  });
                });
              }
            }
            for (let i = 0; i < c.querySelectorAll('input[type=range]').length; i++) {
              const el = c.querySelectorAll<HTMLInputElement>('input[type=range]')[i]!;
              for (const v of ['-5', '0', '1e9', 'abc', '999999999']) {
                guard(`${id} range#${i}=${v}`, () =>
                  act(() => {
                    fireEvent.change(el, { target: { value: v } });
                  }),
                );
              }
            }
            for (let i = 0; i < c.querySelectorAll('select').length; i++) {
              const el = c.querySelectorAll<HTMLSelectElement>('select')[i]!;
              for (const o of [...el.options]) {
                guard(`${id} select#${i}=${o.value}`, () =>
                  act(() => {
                    fireEvent.change(el, { target: { value: o.value } });
                  }),
                );
              }
            }
            // hammer every button three times (add/remove/step...). Re-query each round: the DOM changes.
            for (let round = 0; round < 3; round++) {
              const btns = [...c.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
              for (const b of btns) {
                if (!b.isConnected) continue;
                guard(
                  `${id} button[${b.textContent?.slice(0, 20) || b.getAttribute('aria-label')}] round${round}`,
                  () =>
                    act(() => {
                      fireEvent.click(b);
                    }),
                );
              }
            }
            // Every field at its maximum, then at its minimum, then hammer all buttons again.
            for (const v of ['99999999999999999999', '-99999999999999999999', '0']) {
              for (let i = 0; i < fields().length; i++) {
                const el = fields()[i];
                if (!el) break;
                guard(`${id} all-fields=${v} #${i}`, () => {
                  act(() => {
                    fireEvent.change(el, { target: { value: v } });
                  });
                  act(() => {
                    fireEvent.blur(el);
                  });
                });
              }
              for (const el of c.querySelectorAll<HTMLInputElement>('input[type=range]')) {
                guard(`${id} all-ranges=${v}`, () =>
                  act(() => {
                    fireEvent.change(el, {
                      target: { value: v === '0' ? el.min : v.startsWith('-') ? el.min : el.max },
                    });
                  }),
                );
              }
              for (const el of c.querySelectorAll<HTMLSelectElement>('select')) {
                const last = el.options[el.options.length - 1];
                if (last)
                  guard(`${id} all-selects`, () =>
                    act(() => {
                      fireEvent.change(el, {
                        target: { value: v.startsWith('-') ? el.options[0]!.value : last.value },
                      });
                    }),
                  );
              }
              scan(id, `fields=${v}`, c);
              for (const b of [
                ...c.querySelectorAll<HTMLButtonElement>('button:not([disabled])'),
              ]) {
                if (!b.isConnected) continue;
                guard(
                  `${id} extreme(${v}) button[${b.textContent?.slice(0, 20) || b.getAttribute('aria-label')}]`,
                  () =>
                    act(() => {
                      fireEvent.click(b);
                    }),
                );
              }
            }
            scan(id, 'after extremes', c);
            for (let k = 0; k < 40; k++) {
              const add = [
                ...c.querySelectorAll<HTMLButtonElement>('button:not([disabled])'),
              ].filter((b) =>
                /add|\+|new|more/i.test(b.textContent ?? b.getAttribute('aria-label') ?? ''),
              );
              if (!add.length) break;
              guard(`${id} spam-add`, () =>
                act(() => {
                  fireEvent.click(add[k % add.length]!);
                }),
              );
            }
          }
          if (search === '') scan(id, 'end', r.container);
          cleanup();
        }
        vi.restoreAllMocks();
      },
      120000,
    );
  }
  it('left no crash, console warning about NaN/Infinity, or NaN on screen', () => {
    expect(failures).toEqual([]);
  });
});
