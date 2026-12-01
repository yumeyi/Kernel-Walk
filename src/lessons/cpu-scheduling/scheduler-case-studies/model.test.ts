import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  applyWindowsEvent,
  BANDS,
  SOLARIS_TS_TABLE,
  solarisBandFor,
  stepSolaris,
  solarisRowFor,
  solarisTableRows,
  stepSolarisPrio,
  WIN32_BASE,
} from './model';

describe('scheduler-case-studies model', () => {
  it('enforces Windows base matrix, boost ceiling at 15, decay floor at base, and RT immutability', () => {
    expect(WIN32_BASE.normal.normal).toBe(8);
    expect(WIN32_BASE.high.normal).toBe(13);
    expect(WIN32_BASE.realtime.normal).toBe(24);

    // Variable thread (base 8): keyboard boost +6 -> 14, high (base 13) + 6 caps at 15.
    expect(applyWindowsEvent(8, 8, 'io-keyboard')).toBe(14);
    expect(applyWindowsEvent(13, 13, 'io-keyboard')).toBe(15);
    // Decay drops by 1 per quantum, never below base.
    expect(applyWindowsEvent(8, 10, 'quantum-expire')).toBe(9);
    expect(applyWindowsEvent(8, 8, 'quantum-expire')).toBe(8);

    // Real-time thread (base 24) ignores dynamic boost and decay.
    expect(applyWindowsEvent(24, 24, 'io-keyboard')).toBe(24);
    expect(applyWindowsEvent(24, 24, 'quantum-expire')).toBe(24);
  });

  it('steps Solaris TS dispatch table on quantum expiration and sleep wakeup', () => {
    // Values from the default illumos ts_dptbl (quanta at hz = 100).
    expect(SOLARIS_TS_TABLE[0]).toEqual({ prio: 0, quantum: 200, onExpire: 0, onSleep: 50 });
    expect(SOLARIS_TS_TABLE[8]).toEqual({ prio: 40, quantum: 40, onExpire: 30, onSleep: 55 });
    expect(SOLARIS_TS_TABLE[10]).toEqual({ prio: 50, quantum: 40, onExpire: 40, onSleep: 58 });
    expect(SOLARIS_TS_TABLE[12]).toEqual({ prio: 59, quantum: 20, onExpire: 49, onSleep: 59 });

    // Row 10 (prio 50) expires -> 40 (row 8); row 4 (prio 20) wakes from sleep -> 52 (band of row 10).
    expect(stepSolaris(10, 'expire')).toEqual({ prio: 40, rowIndex: 8 });
    expect(stepSolaris(4, 'sleep')).toEqual({ prio: 52, rowIndex: 10 });

    // Exact priorities use the row of their band: 49 is in the 45–49 band, 55–58 in the 55 band.
    expect(stepSolarisPrio(59, 'expire')).toEqual({ prio: 49, rowIndex: 9, quantum: 40 });
    // every priority has its own row in ts_dptbl: 49 → 39 and 58 → 48 (not the band's 35 / 45)
    expect(stepSolarisPrio(49, 'expire')).toEqual({ prio: 39, rowIndex: 7, quantum: 80 });
    expect(stepSolarisPrio(58, 'expire').prio).toBe(48);
    expect(stepSolarisPrio(46, 'sleep').prio).toBe(57);
    for (const r of SOLARIS_TS_TABLE) {
      expect(stepSolarisPrio(r.prio, 'expire').prio).toBe(r.onExpire);
      expect(stepSolarisPrio(r.prio, 'sleep').prio).toBe(r.onSleep);
    }
    expect(solarisBandFor(55).row.quantum).toBe(40);
    expect(solarisBandFor(58).row.quantum).toBe(40);
    expect(solarisBandFor(59).row.quantum).toBe(20);
    expect(stepSolarisPrio(20, 'sleep')).toEqual({ prio: 52, rowIndex: 10, quantum: 40 });
  });

  it('maps every band mark to a line in code.ts', () => {
    for (const b of BANDS) {
      for (const m of b.marks) {
        expect(code.marks[m]?.length ?? 0, `${b.id}: unknown mark ${m}`).toBeGreaterThan(0);
      }
    }
  });
  it('the highlighted Solaris row is the exact priority, so its columns match the next event', () => {
    for (let p = 0; p <= 59; p++) {
      const cur = solarisTableRows(p).filter((r) => r.current);
      expect(cur, String(p)).toHaveLength(1);
      expect(cur[0]!.prio).toBe(p);
      expect(cur[0]!.onExpire).toBe(stepSolarisPrio(p, 'expire').prio);
      expect(cur[0]!.onSleep).toBe(stepSolarisPrio(p, 'sleep').prio);
    }
    expect(solarisRowFor(52)).toEqual({ prio: 52, quantum: 40, onExpire: 42, onSleep: 58 });
    expect(solarisTableRows(50)).toHaveLength(SOLARIS_TS_TABLE.length);
    expect(solarisTableRows(52)).toHaveLength(SOLARIS_TS_TABLE.length + 1);
  });
});

describe('scheduler-case-studies code (Fix6)', () => {
  it('the Windows boost never lowers a thread that is already boosted higher, as in the model', () => {
    expect(code.code).toContain('t->curr = max(t->curr, min(15, t->base + boost));');
    expect(applyWindowsEvent(8, 14, 'io-disk')).toBe(14);
  });
});
