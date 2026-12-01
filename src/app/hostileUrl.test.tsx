import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { routes } from './router';

const BAD = ['', 'NaN', '-1', '99999999999', '__proto__', '%E0%A4%A', '.*', 'a'.repeat(20000)];
const PAGES = [
  '/en',
  '/zh-TW',
  '/en/path',
  '/en/glossary',
  '/en/system',
  '/en/system?scenario=read-file',
  '/en/__proto__/x',
  '/xx/yy',
  '/en/os-structure/nope',
  '/en/cpu-scheduling/cpu-scheduler',
  '//glossary',
  '//zh-TW/glossary',
];
const KEYS = [
  'q',
  'type',
  'level',
  'chapter',
  'view',
  'focus',
  'target',
  'step',
  'scenario',
  'variant',
  'cores',
  'preset',
  'mode',
];
const problems: string[] = [];
let ctx = '';
window.addEventListener('error', (e) => {
  problems.push(`${ctx}: ${e.error?.message ?? e.message}`);
  e.preventDefault();
});

describe('hostile URLs', () => {
  it('never crash any page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    for (const page of PAGES) {
      for (const key of KEYS) {
        for (const bad of BAD) {
          const sep = page.includes('?') ? '&' : '?';
          const url = `${page}${sep}${key}=${encodeURIComponent(bad)}`;
          ctx = url.slice(0, 80);
          try {
            const router = createMemoryRouter(routes, { initialEntries: [url] });
            const { container } = render(<RouterProvider router={router} />);
            await act(async () => {
              await new Promise((r) => setTimeout(r, 0));
            });
            // alert boundary text means a region fell back
            if (
              /This part of the lesson failed to load/.test(container.textContent ?? '') &&
              !/Not found/i.test(container.textContent ?? '')
            )
              problems.push(`${ctx}: fallback text shown`);
            for (const el of container.querySelectorAll<HTMLInputElement>(
              'input[type=search], input[type=text]',
            ))
              fireEvent.change(el, { target: { value: bad } });
          } catch (e) {
            problems.push(`${ctx}: ${(e as Error).message.split('\n')[0]}`);
          }
          cleanup();
        }
      }
    }
    vi.restoreAllMocks();
    expect(problems).toEqual([]);
  }, 600000);
});
