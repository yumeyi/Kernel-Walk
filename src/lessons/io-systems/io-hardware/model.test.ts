import { describe, expect, it } from 'vitest';
import {
  EDGES,
  MODES,
  NODES,
  NODE_H,
  NODE_W,
  VIEW,
  edgeEndpoints,
  nodeOf,
  splitName,
  textWidth,
} from './model';
import { PRESETS } from './presets';

const inside = (px: number, py: number, id: string, pad = 0) => {
  const n = nodeOf(id);
  return px > n.x + pad && px < n.x + NODE_W - pad && py > n.y + pad && py < n.y + NODE_H - pad;
};

describe('io-hardware model', () => {
  it('has unique ids and every edge endpoint exists in the same mode', () => {
    expect(new Set(NODES.map((x) => x.id)).size).toBe(NODES.length);
    expect(new Set(EDGES.map((x) => x.id)).size).toBe(EDGES.length);
    for (const e of EDGES) {
      expect(nodeOf(e.from).mode, e.id).toBe(e.mode);
      expect(nodeOf(e.to).mode, e.id).toBe(e.mode);
    }
  });

  it('keeps every box inside the view and boxes of one mode apart', () => {
    for (const mode of MODES) {
      const ns = NODES.filter((x) => x.mode === mode);
      expect(ns.length).toBeGreaterThan(3);
      for (const a of ns) {
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeGreaterThanOrEqual(0);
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

  it('no arrow passes through or grazes a box other than its two ends', () => {
    for (const e of EDGES) {
      const { sx, sy, ex, ey } = edgeEndpoints(e);
      for (const o of NODES)
        if (o.mode === e.mode) {
          expect(inside(sx, sy, o.id, 0), `${e.id} start inside ${o.id}`).toBe(false);
          expect(inside(ex, ey, o.id, 0), `${e.id} end inside ${o.id}`).toBe(false);
        }
      for (let i = 0; i <= 100; i++) {
        const px = sx + ((ex - sx) * i) / 100;
        const py = sy + ((ey - sy) * i) / 100;
        for (const o of NODES)
          if (o.mode === e.mode && o.id !== e.from && o.id !== e.to)
            expect(inside(px, py, o.id, -6), `${e.id} crosses or grazes ${o.id}`).toBe(false);
      }
    }
  });

  it('orders regs edges in the send-byte handshake sequence followed by input', () => {
    expect(EDGES.filter((e) => e.mode === 'regs').map((e) => e.id)).toEqual([
      'r3',
      'r2',
      'r1',
      'r5',
      'r6',
      'r7',
      'r8',
      'r4',
    ]);
  });

  it('every tour question selects an existing box of its own topic', () => {
    for (const p of PRESETS) expect(nodeOf(p.select).mode).toBe(p.mode);
    for (const mode of MODES) expect(PRESETS.some((p) => p.mode === mode)).toBe(true);
  });

  it('every box is reachable by at least one arrow', () => {
    for (const n of NODES)
      expect(
        EDGES.some((e) => e.from === n.id || e.to === n.id),
        n.id,
      ).toBe(true);
  });

  it('has text in both locales for every node, edge and question', () => {
    const loc = (l: { en: string; 'zh-TW': string }) => l.en.length >= 3 && l['zh-TW'].length >= 2;
    for (const n of NODES)
      for (const f of [n.name, n.what, n.how, n.watch]) expect(loc(f), n.id).toBe(true);
    for (const e of EDGES) expect(loc(e.label), e.id).toBe(true);
    for (const p of PRESETS) expect(loc(p.question), p.id).toBe(true);
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  it('wraps every box name onto at most two lines within box width', () => {
    for (const n of NODES)
      for (const l of [n.name.en, n.name['zh-TW']]) {
        const lines = splitName(l);
        expect(lines.length).toBeLessThanOrEqual(2);
        for (const line of lines)
          expect(textWidth(line), `${n.id}: "${line}"`).toBeLessThanOrEqual(NODE_W - 16);
      }
  });
});
