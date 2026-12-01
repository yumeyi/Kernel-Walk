import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { CHAPTERS } from '@/lessons/parts';
import { HomePage } from '../HomePage';

function Probe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function mount(entry: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/:lang',
        element: (
          <>
            <HomePage />
            <Probe />
          </>
        ),
      },
      { path: '/:lang/*', element: <Probe /> },
    ],
    { initialEntries: [entry] },
  );
  render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return { user: userEvent.setup(), loc: () => screen.getByTestId('loc').textContent };
}

const map = () => screen.findByRole('group', { name: 'Course map of all chapters and lessons' });
const details = () => screen.getByRole('complementary', { name: 'Details' });

describe('home course map', () => {
  it('switches from the list, turning a chapter filter into the map selection', async () => {
    const { user, loc } = mount('/en?chapter=threads&q=x');
    await user.click(screen.getByRole('button', { name: 'Course map' }));
    expect(loc()).toBe('/en?q=x&view=map&focus=ch%3Athreads');
    expect(await map()).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'List' }));
    // and back: the map selection becomes the chapter filter again
    expect(loc()).toBe('/en?q=x&chapter=threads');
  });

  it('shows chapters by default and opens chapter details on click', async () => {
    const { user, loc } = mount('/en?view=map');
    const svg = await map();
    const nodes = svg.querySelectorAll('[data-node]');
    expect(nodes).toHaveLength(CHAPTERS.length);
    // Without a selection, cross-chapter prerequisites are drawn as an overview.
    expect(svg.querySelectorAll('[data-edge="overview"]').length).toBeGreaterThan(10);

    await user.click(within(svg).getByRole('button', { name: 'Chapter 8 CPU Scheduling' }));
    expect(loc()).toBe('/en?view=map&focus=ch%3Acpu-scheduling');
    const panel = details();
    expect(within(panel).getByRole('heading', { name: /CPU Scheduling/ })).toBeInTheDocument();
    expect(svg.querySelectorAll('[data-edge="pre"]').length).toBeGreaterThan(0);

    await user.click(within(panel).getByRole('button', { name: 'Show lessons' }));
    expect(
      within(svg).getByRole('button', { name: /^8\.2 CPU Scheduling Simulator/ }),
    ).toBeVisible();

    // Browse on a chapter returns to the list filtered to that chapter.
    await user.click(within(panel).getByRole('button', { name: 'Browse' }));
    expect(loc()).toBe('/en?chapter=cpu-scheduling');
    expect(screen.getByRole('button', { name: /8\. CPU Scheduling ×/ })).toBeInTheDocument();
  });

  it('opens a lesson from the URL, links Browse to the lesson, and follows relations', async () => {
    const { user, loc } = mount('/en?view=map&focus=cpu-scheduler');
    const svg = await map();
    const panel = details();
    expect(within(panel).getByRole('link', { name: 'Browse' })).toHaveAttribute(
      'href',
      '/en/cpu-scheduling/cpu-scheduler',
    );
    expect(within(panel).getByRole('link', { name: 'Learning path' })).toHaveAttribute(
      'href',
      '/en/path?target=cpu-scheduler',
    );
    expect(svg.querySelectorAll('[data-edge="next"]').length).toBeGreaterThan(0);

    await user.click(within(panel).getByRole('button', { name: /Scheduling Basics/ }));
    expect(loc()).toBe('/en?view=map&focus=scheduling-basics');

    await user.click(within(panel).getByRole('link', { name: 'Browse' }));
    expect(loc()).toBe('/en/cpu-scheduling/scheduling-basics');
  });

  it('hides related-reading edges with the toggle but keeps them listed', async () => {
    const { user, loc } = mount('/en?view=map&focus=cpu-scheduler');
    const svg = await map();
    await screen.findByText(/^Related reading \([1-9]/);
    expect(svg.querySelectorAll('[data-edge="related"]').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Related-reading links' }));
    expect(loc()).toContain('related=0');
    expect(svg.querySelectorAll('[data-edge="related"]')).toHaveLength(0);
    expect(screen.getByText(/^Related reading \([1-9]/)).toBeInTheDocument();
  });

  it('supports roving keyboard focus, Enter to select and Escape to clear', async () => {
    const { user, loc } = mount('/en?view=map');
    const svg = await map();
    const first = within(svg).getByRole('button', { name: 'Chapter 1 Operating System Overview' });
    expect(first).toHaveAttribute('tabindex', '0');
    expect(svg.querySelectorAll('[data-node][tabindex="0"]')).toHaveLength(1);
    first.focus();
    await user.keyboard('{ArrowRight}');
    const second = within(svg).getByRole('button', { name: 'Chapter 2 Hardware Foundations' });
    expect(second).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(loc()).toBe('/en?view=map&focus=ch%3Ahardware');
    await user.keyboard('{Escape}');
    expect(loc()).toBe('/en?view=map');
  });

  it('keeps keyboard focus on the chapter when a deselected lesson is hidden again', async () => {
    const { user, loc } = mount('/en?view=map&focus=cpu-scheduler');
    const svg = await map();
    const lesson = within(svg).getByRole('button', { name: /^8\.2 CPU Scheduling Simulator/ });
    lesson.focus();
    await user.keyboard('{Escape}');
    expect(loc()).toBe('/en?view=map');
    expect(svg.querySelector('[data-node="cpu-scheduler"]')).toBeNull();
    expect(within(svg).getByRole('button', { name: 'Chapter 8 CPU Scheduling' })).toHaveFocus();
  });

  it('announces only the selected name and disables per-chapter expand when all lessons show', async () => {
    const { user } = mount('/en?view=map&focus=ch%3Athreads');
    await map();
    expect(screen.getByText('Chapter 7 Threads', { selector: '[aria-live]' })).toBeInTheDocument();
    expect(details()).not.toHaveAttribute('aria-live');
    await user.click(screen.getByRole('button', { name: 'Show all lessons' }));
    expect(within(details()).getByRole('button', { name: 'Show lessons' })).toBeDisabled();
  });

  it('dims nodes that do not match the search', async () => {
    mount('/en?view=map&q=round%20robin');
    const svg = await map();
    const dim = (name: RegExp) =>
      (within(svg).getByRole('button', { name }) as unknown as SVGGElement).style.opacity;
    expect(dim(/^Chapter 8 CPU Scheduling$/)).toBe('1');
    expect(dim(/^Chapter 17 /)).toBe('0.25');
  });

  it('links lessons and chapters to System in Motion', async () => {
    mount('/en?view=map&focus=interrupts');
    const panel = await screen.findByRole('complementary', { name: 'Details' });
    const link = await within(panel).findByRole(
      'link',
      { name: /^Read a file: Not cached \(read from SSD\), step \d+$/ },
      { timeout: 4000 },
    );
    expect(link.getAttribute('href')).toMatch(/^\/en\/system\?scenario=read-file&step=\d+$/);
  });

  // Fix4 S-system-in-motion-11: "Show all lessons" fitted to the view drew 152 lesson names at
  // 3.8 px (desktop) / 2.4 px (mobile). Names are drawn only from a legible zoom on.
  it('draws lesson names only when they are legible', async () => {
    const { user } = mount('/en?view=map');
    const svg = await map();
    await user.click(screen.getByRole('button', { name: 'Show all lessons' }));
    const lessonTexts = () =>
      [...svg.querySelectorAll('[data-node]')].filter(
        (g) => !g.getAttribute('data-node')!.startsWith('ch:') && g.querySelector('text'),
      ).length;
    const lessons = [...svg.querySelectorAll('[data-node]')].filter(
      (g) => !g.getAttribute('data-node')!.startsWith('ch:'),
    );
    expect(lessons.length).toBeGreaterThan(100);
    // still one accessible node per lesson, but no tiny text
    expect(lessonTexts()).toBe(0);
    expect(screen.getByText('Zoom in to read the lesson names')).toBeInTheDocument();
    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(lessonTexts()).toBe(lessons.length);
    expect(screen.queryByText('Zoom in to read the lesson names')).toBeNull();
  });
});
