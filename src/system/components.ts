/**
 * The machine drawn on the system-in-motion page: three layers (user space, kernel, hardware),
 * fixed positions in a 1000 × 640 view box, and the wiring that message paths follow.
 */

export const VIEW = { w: 1000, h: 640 } as const;

export type Layer = 'user' | 'kernel' | 'hw';

export const PROC_IDS = ['p1', 'p2', 'p3'] as const;
export type ProcId = (typeof PROC_IDS)[number];

/** Kernel slots, left to right. Scenarios may relabel them (e.g. `driver` → keyboard driver). */
export const KERNEL_IDS = ['syscall', 'vfs', 'pcache', 'blk', 'driver', 'isr', 'sched'] as const;
export type KernelId = (typeof KERNEL_IDS)[number];

export const CPU_PARTS = ['tlb', 'cache', 'timer'] as const;
export type CpuPartId = `cpu${0 | 1}.${(typeof CPU_PARTS)[number]}`;

export const RAM_IDS = ['ram.kernel', 'ram.pc', 'ram.buf'] as const;
export type RamId = (typeof RAM_IDS)[number];

export const DEVICE_IDS = ['keyboard', 'display', 'firmware', 'nic', 'disk'] as const;
export type DeviceId = (typeof DEVICE_IDS)[number];

export type CompId =
  ProcId | KernelId | 'cpu0' | 'cpu1' | CpuPartId | 'ram' | RamId | 'intc' | 'bus' | DeviceId;

/** Rows decide how paths are routed between components. */
type Row = 'user' | 'kernel' | 'hw' | 'cpupart' | 'ram' | 'dev' | 'bus';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  row: Row;
  layer: Layer;
  /** For parts drawn inside another box (CPU parts, RAM regions). */
  parent?: CompId;
}

const kernelBox = (i: number): Box => ({
  x: 20 + i * 140,
  y: 160,
  w: 128,
  h: 70,
  row: 'kernel',
  layer: 'kernel',
});
const procBox = (i: number): Box => ({
  x: 150 + i * 280,
  y: 30,
  w: 262,
  h: 72,
  row: 'user',
  layer: 'user',
});
const cpuBox = (i: number): Box => ({
  x: 20 + i * 215,
  y: 345,
  w: 200,
  h: 130,
  row: 'hw',
  layer: 'hw',
});
const cpuPart = (cpu: 0 | 1, i: number): Box => ({
  x: 20 + cpu * 215 + 12 + i * 60,
  y: 443,
  w: 56,
  h: 24,
  row: 'cpupart',
  layer: 'hw',
  parent: `cpu${cpu}`,
});
const ramPart = (i: number): Box => ({
  x: 460 + i * 108,
  y: 377,
  w: 100,
  h: 86,
  row: 'ram',
  layer: 'hw',
  parent: 'ram',
});

export const BUS_Y = 505;
/** y of the lane between the user and kernel layers (the system-call boundary). */
export const USER_LANE_Y = 124;
/** y of the lane between kernel software and the CPUs it runs on. */
export const KERNEL_LANE_Y = 298;
/** y of the lane under the kernel row, for non-adjacent kernel components. */
export const KERNEL_INNER_LANE_Y = 248;

export const LAYER_BANDS: Record<Layer, { y: number; h: number }> = {
  user: { y: 8, h: 104 },
  kernel: { y: 134, h: 152 },
  hw: { y: 312, h: 320 },
};

export const BOXES: Record<CompId, Box> = {
  p1: procBox(0),
  p2: procBox(1),
  p3: procBox(2),
  syscall: kernelBox(0),
  vfs: kernelBox(1),
  pcache: kernelBox(2),
  blk: kernelBox(3),
  driver: kernelBox(4),
  isr: kernelBox(5),
  sched: kernelBox(6),
  cpu0: cpuBox(0),
  cpu1: cpuBox(1),
  'cpu0.tlb': cpuPart(0, 0),
  'cpu0.cache': cpuPart(0, 1),
  'cpu0.timer': cpuPart(0, 2),
  'cpu1.tlb': cpuPart(1, 0),
  'cpu1.cache': cpuPart(1, 1),
  'cpu1.timer': cpuPart(1, 2),
  ram: { x: 450, y: 345, w: 335, h: 130, row: 'hw', layer: 'hw' },
  'ram.kernel': ramPart(0),
  'ram.pc': ramPart(1),
  'ram.buf': ramPart(2),
  intc: { x: 800, y: 345, w: 180, h: 130, row: 'hw', layer: 'hw' },
  bus: { x: 20, y: BUS_Y - 4, w: 960, h: 8, row: 'bus', layer: 'hw' },
  keyboard: { x: 20, y: 540, w: 150, h: 70, row: 'dev', layer: 'hw' },
  display: { x: 185, y: 540, w: 150, h: 70, row: 'dev', layer: 'hw' },
  firmware: { x: 350, y: 540, w: 170, h: 70, row: 'dev', layer: 'hw' },
  nic: { x: 545, y: 540, w: 220, h: 70, row: 'dev', layer: 'hw' },
  disk: { x: 790, y: 540, w: 190, h: 70, row: 'dev', layer: 'hw' },
};

export const COMPONENTS = Object.keys(BOXES) as CompId[];

/** Components that are physically wired to the system bus / interconnect. */
const ON_BUS = new Set<CompId>([
  'cpu0',
  'cpu1',
  'cpu0.cache',
  'cpu1.cache',
  'ram',
  ...RAM_IDS,
  'intc',
  ...DEVICE_IDS,
]);
const CPUS = new Set<CompId>(['cpu0', 'cpu1']);

export type Point = readonly [number, number];

const cx = (b: Box) => b.x + b.w / 2;
const bottom = (b: Box) => b.y + b.h;

/**
 * Whether a hop between two components is allowed. Hardware talks over the bus, except that a
 * CPU's own parts talk to their core directly. Software talks to software in the same or a
 * neighboring layer, and reaches hardware only through a CPU: the code runs on a CPU, which then
 * issues the bus transaction.
 */
export function hopAllowed(a: CompId, b: CompId): boolean {
  if (a === b) return false;
  if (a === 'bus' || b === 'bus') return ON_BUS.has(a === 'bus' ? b : a);
  const ba = BOXES[a];
  const bb = BOXES[b];
  if (ba.row === 'cpupart' || bb.row === 'cpupart') {
    const [part, other] = ba.row === 'cpupart' ? [a, b] : [b, a];
    const core = BOXES[part].parent!;
    if (other === core) return true;
    // TLB ↔ cache of the same core: the page walker reads page tables through the cache.
    return (
      BOXES[other].parent === core &&
      [part, other].every((p) => p.endsWith('.tlb') || p.endsWith('.cache'))
    );
  }
  if (ba.layer === 'hw' && bb.layer === 'hw') return false; // hardware never bypasses the bus
  if (ba.layer === 'hw' || bb.layer === 'hw') {
    return CPUS.has(ba.layer === 'hw' ? a : b) && (ba.layer === 'kernel' || bb.layer === 'kernel');
  }
  return true; // user ↔ kernel or kernel ↔ kernel
}

/** True if no other box of the same row lies horizontally between a and b. */
function adjacent(a: Box, b: Box): boolean {
  const [l, r] = a.x < b.x ? [a, b] : [b, a];
  return !Object.values(BOXES).some(
    (o) => o !== a && o !== b && o.row === a.row && o.x > l.x && o.x < r.x,
  );
}

/** Polyline points for one hop. Paths run under the boxes, so they may start inside a box. */
function hop(aId: CompId, bId: CompId): Point[] {
  const a = BOXES[aId];
  const b = BOXES[bId];
  if (bId === 'bus') {
    const start = a.row === 'dev' ? a.y : bottom(a.parent ? BOXES[a.parent] : a);
    return [
      [cx(a), start],
      [cx(a), BUS_Y],
    ];
  }
  if (aId === 'bus') return hop(bId, aId).reverse();
  if (a.row === 'cpupart' && b.row === 'cpupart') {
    const lane = a.y - 10;
    return [
      [cx(a), a.y],
      [cx(a), lane],
      [cx(b), lane],
      [cx(b), b.y],
    ];
  }
  if (a.row === 'cpupart' && b.row === 'hw') return hop(bId, aId).reverse();
  if (b.row === 'cpupart' && a.row === 'hw') {
    // Core → one of its parts: drop from below the running line into the top of the part box.
    return [
      [cx(b), a.y + 75],
      [cx(b), b.y],
    ];
  }
  if (a.row === b.row) {
    const y = a.y + a.h / 2;
    if (adjacent(a, b)) {
      return a.x < b.x
        ? [
            [a.x + a.w, y],
            [b.x, y],
          ]
        : [
            [a.x, y],
            [b.x + b.w, y],
          ];
    }
    const lane = KERNEL_INNER_LANE_Y;
    return [
      [cx(a), bottom(a)],
      [cx(a), lane],
      [cx(b), lane],
      [cx(b), bottom(b)],
    ];
  }
  const [up, down, flip] = a.y < b.y ? [a, b, false] : [b, a, true];
  const lane = up.layer === 'user' ? USER_LANE_Y : KERNEL_LANE_Y;
  const pts: Point[] = [
    [cx(up), bottom(up)],
    [cx(up), lane],
    [cx(down), lane],
    [cx(down), down.y],
  ];
  return flip ? pts.reverse() : pts;
}

/** Full polyline for a path through several components (consecutive duplicates removed). */
export function pathPoints(path: readonly CompId[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    for (const p of hop(path[i]!, path[i + 1]!)) {
      const last = out.at(-1);
      if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
    }
  }
  return out;
}

export function pathD(path: readonly CompId[]): string {
  return pathPoints(path)
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`)
    .join(' ');
}

/** Hardware-to-hardware route over the interconnect, e.g. viaBus('disk', 'ram.pc'). */
export const viaBus = (a: CompId, b: CompId): CompId[] => [a, 'bus', b];
