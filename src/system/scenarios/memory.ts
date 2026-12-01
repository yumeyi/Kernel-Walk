import type { Frame, PteView, VmRegion } from '../engine';

/** Shared, illustrative memory data for the scenarios. */

export const KERNEL_FRAMES: Frame = { pfn: '0x01000–0x03fff', use: 'frame.kernel', tone: 'muted' };

export const vm = (
  start: string,
  end: string,
  perm: string,
  name: string,
  resident: VmRegion['resident'] = 'yes',
): VmRegion => ({ start, end, perm, name, resident });

const NO_BITS = { P: false, RW: false, US: false, A: false, D: false, NX: false };

/**
 * Build a PTE view from the low flag bits and NX. `flags` uses the x86 layout:
 * bit 0 P, 1 RW, 2 US, 5 A, 6 D.
 */
export function pte(va: string, pfn: string, flags: number, nx: boolean): PteView {
  const raw = (nx ? 0x8000000000000000n : 0n) | (BigInt(pfn) << 12n) | BigInt(flags);
  return {
    va,
    pfn,
    raw: `0x${raw.toString(16).padStart(16, '0')}`,
    bits: {
      P: (flags & 1) !== 0,
      RW: (flags & 2) !== 0,
      US: (flags & 4) !== 0,
      A: (flags & 0x20) !== 0,
      D: (flags & 0x40) !== 0,
      NX: nx,
    },
  };
}

/** A not-present entry: either never mapped (raw 0) or holding a swap location. */
export function notPresent(va: string, raw: string): PteView {
  return { va, pfn: '—', raw, bits: NO_BITS };
}
