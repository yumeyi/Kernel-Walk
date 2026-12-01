import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { Player, type PlayerMarker } from './Player';
import { usePlayer } from './usePlayer';

const MARKERS: PlayerMarker[] = [
  { index: 6, tone: 'err', label: 'late' },
  { index: 2, tone: 'ok', label: 'early' },
];

function Harness({ locale = 'en' }: { locale?: 'en' | 'zh-TW' }) {
  const player = usePlayer(10);
  return (
    <I18nProvider locale={locale}>
      <Player player={player} markers={MARKERS} />
      <output data-testid="i">{player.index}</output>
    </I18nProvider>
  );
}

describe('Player markers', () => {
  it('jumps to the next and previous event with the buttons and [ / ] keys', () => {
    render(<Harness />);
    const at = () => screen.getByTestId('i').textContent;
    expect(screen.getByRole('button', { name: /^Previous event$/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next event: early' }));
    expect(at()).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Next event: late' }));
    expect(at()).toBe('6');
    expect(screen.getByRole('button', { name: /^Next event$/ })).toBeDisabled();

    fireEvent.keyDown(window, { key: '[' });
    expect(at()).toBe('2');
    fireEvent.keyDown(window, { key: ']' });
    expect(at()).toBe('6');
  });

  it('labels the event buttons with a full-width colon in zh-TW', () => {
    render(<Harness locale="zh-TW" />);
    expect(screen.getByRole('button', { name: '下一個事件：early' })).toBeInTheDocument();
  });

  it('renders no event controls without markers', () => {
    function Plain() {
      const player = usePlayer(3);
      return (
        <I18nProvider locale="en">
          <Player player={player} />
        </I18nProvider>
      );
    }
    render(<Plain />);
    expect(screen.queryByRole('group', { name: 'Jump between events' })).not.toBeInTheDocument();
  });

  it('does not hijack shortcuts when the stage is scrolled behind the sticky header', () => {
    render(
      <I18nProvider locale="en">
        <header style={{ height: 56 }} />
        <section>
          <Harness />
        </section>
      </I18nProvider>,
    );
    const header = document.querySelector('header')!;
    const section = document.querySelector('section')!;
    header.getBoundingClientRect = () =>
      ({
        top: 0,
        bottom: 56,
        height: 56,
        left: 0,
        right: 800,
        width: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    section.getBoundingClientRect = () =>
      ({
        top: -200,
        bottom: 50,
        height: 250,
        left: 0,
        right: 800,
        width: 800,
        x: 0,
        y: -200,
        toJSON: () => ({}),
      }) as DOMRect;

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('i').textContent).toBe('0');
  });

  it('lets focused scrollable role="region" containers handle Space, arrows, Home, and End', () => {
    render(
      <I18nProvider locale="en">
        <Harness />
        <div role="region" aria-label="Scrollable panel" tabIndex={0}>
          line 1
        </div>
      </I18nProvider>,
    );
    const region = screen.getByRole('region', { name: 'Scrollable panel' });
    region.focus();
    for (const key of [' ', 'ArrowRight', 'ArrowLeft', 'Home', 'End']) {
      fireEvent.keyDown(region, { key });
    }
    expect(screen.getByTestId('i').textContent).toBe('0');

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('i').textContent).toBe('1');
  });
});
