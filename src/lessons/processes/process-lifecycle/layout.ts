import { INIT, type Proc } from './engine';

export interface PositionedNode {
  p: Proc;
  x: number;
  y: number;
  w: number;
}

/** Process tree rows by depth below init; children grouped under their parents. */
export function layoutTree(procs: readonly Proc[]): { nodes: PositionedNode[]; height: number } {
  const depthOf = new Map<number, number>();
  const childrenMap = new Map<number, Proc[]>();
  for (const p of procs) {
    if (p.pid === p.ppid) continue;
    const list = childrenMap.get(p.ppid) ?? [];
    list.push(p);
    childrenMap.set(p.ppid, list);
  }
  const queue: number[] = [];
  if (procs.some((p) => p.pid === INIT)) {
    depthOf.set(INIT, 0);
    queue.push(INIT);
  }
  while (queue.length > 0) {
    const pid = queue.shift()!;
    const d = depthOf.get(pid) ?? 0;
    for (const c of childrenMap.get(pid) ?? []) {
      if (!depthOf.has(c.pid)) {
        depthOf.set(c.pid, d + 1);
        queue.push(c.pid);
      }
    }
  }
  const levels: Proc[][] = [];
  for (const p of procs) {
    const d = depthOf.get(p.pid) ?? 0;
    while (levels.length <= d) levels.push([]);
    levels[d]!.push(p);
  }
  // Siblings sit together, in the order of their parents on the row above, so edges do not cross.
  for (let d = 1; d < levels.length; d++) {
    const parentAt = new Map(levels[d - 1]!.map((p, i) => [p.pid, i]));
    levels[d]!.sort(
      (a, b) =>
        (parentAt.get(a.ppid) ?? Infinity) - (parentAt.get(b.ppid) ?? Infinity) || a.pid - b.pid,
    );
  }
  const nodes: PositionedNode[] = [];
  levels.forEach((row, d) => {
    const w = Math.min(116, Math.max(58, Math.floor(560 / Math.max(1, row.length)) - 10));
    const y = 12 + d * 52;
    row.forEach((p, i) => {
      const cx = ((i + 0.5) / row.length) * 580 + 10;
      nodes.push({ p, x: cx - w / 2, y, w });
    });
  });
  return { nodes, height: Math.max(120, levels.length * 52 + 16) };
}
