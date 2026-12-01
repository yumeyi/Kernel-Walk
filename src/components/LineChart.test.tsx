import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { LineChart } from './LineChart';

describe('LineChart', () => {
  it('flips a near-top marker label below the point so it is not clipped and supports onSelectX', () => {
    const onSelectX = vi.fn();
    const { container } = render(
      <LineChart
        title="Curve"
        series={[
          {
            label: 'S',
            points: [
              [0, 0],
              [10, 100],
            ],
          },
        ]}
        x={{ domain: [0, 10], label: 'x', ticks: [0, 5, 10], format: String }}
        y={{ domain: [0, 100], label: 'y', ticks: [0, 50, 100], format: String }}
        marker={{ x: 10, y: 100, label: 'Top' }}
        onSelectX={onSelectX}
      />,
    );
    const label = screen.getByText('Top');
    // y=100 maps to plot y=0; label must be flipped below (positive y >= 10), not negative (-10).
    expect(Number(label.getAttribute('y'))).toBeGreaterThanOrEqual(10);

    const overlay = container.querySelector('rect[fill="transparent"]')!;
    vi.spyOn(overlay, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 200,
      bottom: 100,
      width: 200,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(overlay, { clientX: 100 });
    expect(onSelectX).toHaveBeenCalledWith(5);
  });

  it('draws dashed series with a dashed legend swatch so series differ without color', () => {
    const { container } = render(
      <LineChart
        title="Curves"
        series={[
          {
            label: 'A',
            points: [
              [0, 0],
              [1, 1],
            ],
          },
          {
            label: 'B',
            dash: '6 3',
            points: [
              [0, 1],
              [1, 0],
            ],
          },
        ]}
        x={{ domain: [0, 1], label: 'x', ticks: [0, 1], format: String }}
        y={{ domain: [0, 1], label: 'y', ticks: [0, 1], format: String }}
      />,
    );
    expect(container.querySelectorAll('path[stroke-dasharray="6 3"]')).toHaveLength(1);
    expect(container.querySelectorAll('li svg line[stroke-dasharray="6 3"]')).toHaveLength(1);
  });
  const two = [
    {
      label: 'FCFS',
      points: [
        [0, 10],
        [5, 20],
        [10, 30],
      ] as [number, number][],
    },
    {
      label: 'RR',
      points: [
        [0, 5],
        [5, 15],
        [10, 25],
      ] as [number, number][],
    },
  ];
  const axes = {
    x: {
      domain: [0, 10] as const,
      label: 'q',
      ticks: [0, 5, 10],
      format: (v: number) => `${v} MB`,
    },
    y: { domain: [0, 40] as const, label: 't', ticks: [0, 20, 40], format: String },
  };

  it('right-aligns the last x tick so it stays inside the chart (L-shared-08)', () => {
    render(<LineChart title="C" series={two} {...axes} />);
    expect(screen.getByText('10 MB').getAttribute('text-anchor')).toBe('end');
    expect(screen.getByText('5 MB').getAttribute('text-anchor')).toBe('middle');
  });

  it('moves the marker label off a reference-line label at the same height (L-shared-09)', () => {
    render(
      <LineChart
        title="C"
        series={two}
        {...axes}
        marker={{ x: 9, y: 30, label: 'You' }}
        refLines={[{ y: 30, label: 'Limit' }]}
      />,
    );
    const you = Number(screen.getByText('You').getAttribute('y'));
    const limit = Number(screen.getByText('Limit').getAttribute('y'));
    expect(Math.abs(you - limit)).toBeGreaterThanOrEqual(14);
  });

  it('reads out every series by name and steps with the keyboard (L-shared-10)', () => {
    const onSelectX = vi.fn();
    render(<LineChart title="C" series={two} {...axes} onSelectX={onSelectX} />);
    const plot = screen.getByRole('button', { name: 'C: q' });
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    expect(screen.getByText('FCFS: 20')).toBeInTheDocument();
    expect(screen.getByText('RR: 15')).toBeInTheDocument();
    fireEvent.keyDown(plot, { key: 'Enter' });
    expect(onSelectX).toHaveBeenCalledWith(5);
  });

  it('uses the full-width colon in zh-TW labels', () => {
    render(
      <I18nProvider locale="zh-TW">
        <LineChart title="曲線" series={two} {...axes} onSelectX={() => {}} />
      </I18nProvider>,
    );
    const plot = screen.getByRole('button', { name: '曲線：q' });
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    expect(screen.getByText('FCFS：20')).toBeInTheDocument();
  });
});
