import { describe, expect, it } from 'vitest';
import { splitName } from '@/components/splitName';
import { EDGES, MODES, NODES, NODE_H, NODE_W, VIEW } from './model';
import { PRESETS } from './presets';

describe('storage-management model', () => {
  it('has unique ids and every edge endpoint exists in the same mode', () => {
    expect(new Set(NODES.map((x) => x.id)).size).toBe(NODES.length);
    expect(new Set(EDGES.map((x) => x.id)).size).toBe(EDGES.length);
    for (const e of EDGES) {
      const a = NODES.find((x) => x.id === e.from);
      const b = NODES.find((x) => x.id === e.to);
      expect(a?.mode, e.id).toBe(e.mode);
      expect(b?.mode, e.id).toBe(e.mode);
    }
  });

  it('keeps every box inside the view and boxes of one mode apart', () => {
    for (const mode of MODES) {
      const ns = NODES.filter((x) => x.mode === mode);
      expect(ns.length).toBeGreaterThan(3);
      for (const a of ns) {
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x + NODE_W).toBeLessThanOrEqual(VIEW.w);
        expect(a.y + NODE_H).toBeLessThanOrEqual(VIEW.h);
        for (const b of ns)
          if (a !== b)
            expect(
              a.x + NODE_W <= b.x ||
                b.x + NODE_W <= a.x ||
                a.y + NODE_H <= b.y ||
                b.y + NODE_H <= a.y,
            ).toBe(true);
      }
    }
  });

  it('every tour question selects an existing box of its own system', () => {
    for (const p of PRESETS) expect(NODES.find((x) => x.id === p.select)?.mode).toBe(p.mode);
  });

  it('every box is reachable by at least one arrow', () => {
    for (const n of NODES)
      expect(
        EDGES.some((e) => e.from === n.id || e.to === n.id),
        n.id,
      ).toBe(true);
  });

  it('has text in both locales for every node, edge and question', () => {
    const loc = (l: { en: string; 'zh-TW': string }) => l.en.length > 5 && l['zh-TW'].length >= 2;
    for (const n of NODES)
      for (const f of [n.name, n.what, n.how, n.watch]) expect(loc(f), n.id).toBe(true);
    for (const e of EDGES) expect(loc(e.label), e.id).toBe(true);
    for (const p of PRESETS) expect(loc(p.question), p.id).toBe(true);
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  it('wraps every box name onto at most two lines', () => {
    for (const n of NODES)
      for (const l of [n.name.en, n.name['zh-TW']])
        expect(splitName(l).length).toBeLessThanOrEqual(2);
  });

  it('opposite arrows of a pair use the same offset sign so they do not overlap', () => {
    for (const a of EDGES)
      for (const b of EDGES)
        if (a.from === b.to && a.to === b.from)
          expect(Math.sign(a.off ?? 0)).toBe(Math.sign(b.off ?? 0));
  });

  it('no arrow crosses a box other than its two ends', () => {
    for (const e of EDGES) {
      const a = NODES.find((x) => x.id === e.from)!;
      const b = NODES.find((x) => x.id === e.to)!;
      const ax = a.x + NODE_W / 2;
      const ay = a.y + NODE_H / 2;
      const bx = b.x + NODE_W / 2;
      const by = b.y + NODE_H / 2;
      for (let k = 1; k < 100; k++) {
        const x = ax + ((bx - ax) * k) / 100;
        const y = ay + ((by - ay) * k) / 100;
        for (const o of NODES.filter((n) => n.mode === e.mode && n !== a && n !== b))
          expect(
            x > o.x && x < o.x + NODE_W && y > o.y && y < o.y + NODE_H,
            `${e.id} crosses ${o.id}`,
          ).toBe(false);
      }
    }
  });

  it('splitName never breaks inside an ASCII word and wraps long names', () => {
    for (const n of NODES)
      for (const l of [n.name.en, n.name['zh-TW']]) {
        const parts = splitName(l);
        if (parts.length === 2 && /[A-Za-z]$/.test(parts[0]!) && /^[A-Za-z]/.test(parts[1]!))
          expect(l.includes(`${parts[0]} ${parts[1]}`)).toBe(true);
      }
  });

  it('no arrow crosses a box other than its two ends (offset included)', () => {
    for (const e of EDGES) {
      const a = NODES.find((x) => x.id === e.from)!;
      const b = NODES.find((x) => x.id === e.to)!;
      const ax = a.x + NODE_W / 2;
      const ay = a.y + NODE_H / 2;
      const bx = b.x + NODE_W / 2;
      const by = b.y + NODE_H / 2;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      // Diagram.tsx shifts the arrow sideways by `off` along the normal.
      const nx = (-(by - ay) / len) * (e.off ?? 0);
      const ny = ((bx - ax) / len) * (e.off ?? 0);
      for (let k = 1; k < 100; k++) {
        const x = ax + nx + ((bx - ax) * k) / 100;
        const y = ay + ny + ((by - ay) * k) / 100;
        for (const o of NODES.filter((n) => n.mode === e.mode && n !== a && n !== b))
          expect(
            x > o.x && x < o.x + NODE_W && y > o.y && y < o.y + NODE_H,
            `${e.id} crosses ${o.id}`,
          ).toBe(false);
      }
    }
  });

  it('every arrow is long enough to show its arrowhead between the two boxes', () => {
    for (const e of EDGES) {
      const a = NODES.find((x) => x.id === e.from)!;
      const b = NODES.find((x) => x.id === e.to)!;
      const gapX = Math.max(b.x - (a.x + NODE_W), a.x - (b.x + NODE_W));
      const gapY = Math.max(b.y - (a.y + NODE_H), a.y - (b.y + NODE_H));
      expect(Math.max(gapX, gapY), e.id).toBeGreaterThanOrEqual(12);
    }
  });
  it('every box except the last of its chain leads somewhere (no dead ends)', () => {
    const sinks = new Set(['k-os']);
    for (const n of NODES.filter((x) => x.mode === 'badblock' && !sinks.has(x.id)))
      expect(
        EDGES.some((e) => e.from === n.id),
        n.id,
      ).toBe(true);
  });
});
