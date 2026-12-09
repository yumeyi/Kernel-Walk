import { describe, expect, it } from 'vitest';
import { N } from './engine';
import { chopstickAngle, seatAngle } from './table';

const rad = (d: number) => (d * Math.PI) / 180;
const at = (deg: number) => [Math.cos(rad(deg)), Math.sin(rad(deg))] as const; // SVG: y grows down

// Fix16 L-U11-04: every philosopher held ci in the right hand on screen, while the conventions say
// Pi has ci on the left and c(i+1) on the right.
describe('dining-philosophers table drawing', () => {
  it.each(Array.from({ length: N }, (_, i) => i))(
    'P%i has ci on the left, c(i+1) on the right',
    (i) => {
      const [sx, sy] = at(seatAngle(i));
      // facing the centre: forward = −seat; left hand = forward rotated 90° counter-clockwise as seen
      // from above, i.e. (fy, −fx) in SVG coordinates
      const [fx, fy] = [-sx, -sy];
      const left = [fy, -fx] as const;
      const side = (k: number) => {
        const [cx, cy] = at(chopstickAngle(k));
        return (cx - sx) * left[0] + (cy - sy) * left[1];
      };
      expect(side(i)).toBeGreaterThan(0);
      expect(side((i + 1) % N)).toBeLessThan(0);
    },
  );
  it('each chopstick lies halfway between its two philosophers', () => {
    for (let k = 0; k < N; k++) {
      const gap = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
      expect(gap(chopstickAngle(k), seatAngle(k))).toBeCloseTo(180 / N);
      expect(gap(chopstickAngle(k), seatAngle((k + N - 1) % N))).toBeCloseTo(180 / N);
    }
  });
});
