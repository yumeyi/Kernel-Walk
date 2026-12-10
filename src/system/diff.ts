import { PROC_IDS, type CompId } from './components';
import {
  COUNTERS,
  cr3Of,
  type CounterId,
  type CacheLine,
  type Cell,
  type PteView,
  type SystemState,
  type TlbEntry,
} from './engine';
import type { StringKey } from './strings';

/** A localizable value: a string key plus its parameters, or untranslated code-like text. */
export type Shown =
  | { key: StringKey; params?: Readonly<Record<string, string | number>> }
  /** `note`: a plain-language annotation shown after the value (translated by the view). */
  | { raw: string; note?: string };

export type ChangeField =
  | 'mode'
  | 'running'
  | 'rip'
  | 'rsp'
  | 'rax'
  | 'rdi'
  | 'rsi'
  | 'rdx'
  | 'rflags'
  | 'cr2'
  | 'cr3'
  | 'tlb'
  | 'cache'
  | 'status'
  | 'cpu'
  | 'program'
  | 'vruntime'
  | 'fds'
  | 'pte'
  | 'nvmeSq'
  | 'nvmeCq'
  | 'content'
  | 'counter';

export interface Change {
  /** `counters`: the system-wide counts (Time & counts tab), not a component on the stage. */
  comp: CompId | 'counters';
  field: ChangeField;
  /** For `field: 'counter'`: which count changed. */
  counter?: CounterId;
  /** `null`: did not exist before / no longer shown. */
  from: Shown | null;
  to: Shown | null;
}

const cellShown = (c: Cell | undefined): Shown | null =>
  c ? { key: c.text, params: c.params } : null;
const rawOrNull = (v: string): Shown | null => (v === '—' ? null : { raw: v });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A register's value without its annotation: `0x401000 (_start)` → `0x401000`. */
export const regValue = (v: string) => v.replace(/\s*\(.*\)$/, '');
/** Registers change only when the value does; a new annotation alone is not a change. */
const regChanged = (a: string, b: string) => regValue(a) !== regValue(b);

const fmtTlb = (e?: TlbEntry): Shown | null => (e ? { raw: `${e.vpn} → ${e.pfn}` } : null);
const fmtCache = (l?: CacheLine): Shown | null =>
  l ? { raw: `${l.state} ${l.addr}`, note: l.what } : null;
const fmtPte = (p: PteView | null): Shown | null => {
  if (!p) return null;
  const flags = [p.bits.P ? 'P=1' : 'P=0'];
  if (p.bits.RW) flags.push('RW');
  if (p.bits.D) flags.push('D');
  // i18n-ok: PTE flags are notation
  return { raw: `${p.va} → ${p.pfn} (${flags.join(', ')})` };
};

/** What changed from one step to the next, in display order (CPUs, processes, memory, components). */
export function diffStates(before: SystemState, after: SystemState): Change[] {
  const out: Change[] = [];
  after.cpus.forEach((c, i) => {
    const b = before.cpus[i];
    const comp = `cpu${i}` as CompId;
    if (!b) return;
    if (b.mode !== c.mode) {
      out.push({
        comp,
        field: 'mode',
        from: { key: `mode.${b.mode}` },
        to: { key: `mode.${c.mode}` },
      });
    }
    if (b.running !== c.running) {
      out.push({ comp, field: 'running', from: { key: b.running }, to: { key: c.running } });
    }
    const bReg = before.regs[i];
    const aReg = after.regs[i]!;
    if (bReg) {
      // Every register the CPU panel shows, except RIP (it moves on almost every step and is
      // listed only when nothing else changed).
      for (const r of ['rsp', 'rax', 'rdi', 'rsi', 'rdx', 'rflags', 'cr2'] as const) {
        if (regChanged(bReg[r], aReg[r])) {
          out.push({ comp, field: r, from: rawOrNull(bReg[r]), to: rawOrNull(aReg[r]) });
        }
      }
      const bCr3 = cr3Of(before, i);
      const aCr3 = cr3Of(after, i);
      if (regChanged(bCr3, aCr3)) {
        out.push({ comp, field: 'cr3', from: rawOrNull(bCr3), to: rawOrNull(aCr3) });
      }
    }
    const bTlb = new Map((before.tlb[i] ?? []).map((e) => [`${e.vpn}#${e.pcid}`, e]));
    const aTlb = new Map((after.tlb[i] ?? []).map((e) => [`${e.vpn}#${e.pcid}`, e]));
    for (const k of new Set([...bTlb.keys(), ...aTlb.keys()])) {
      const prevE = bTlb.get(k);
      const nextE = aTlb.get(k);
      if (!same(prevE, nextE)) {
        out.push({
          comp: `cpu${i}.tlb` as CompId,
          field: 'tlb',
          from: fmtTlb(prevE),
          to: fmtTlb(nextE),
        });
      }
    }
    const bCache = new Map((before.cache[i] ?? []).map((l) => [l.addr, l]));
    const aCache = new Map((after.cache[i] ?? []).map((l) => [l.addr, l]));
    for (const k of new Set([...bCache.keys(), ...aCache.keys()])) {
      const prevL = bCache.get(k);
      const nextL = aCache.get(k);
      if (!same(prevL, nextL)) {
        out.push({
          comp: `cpu${i}.cache` as CompId,
          field: 'cache',
          from: fmtCache(prevL),
          to: fmtCache(nextL),
        });
      }
    }
  });
  for (const id of PROC_IDS) {
    const b = before.procs[id];
    const a = after.procs[id];
    const shownStatus = (s: typeof a.status): Shown | null =>
      s === 'absent' ? null : { key: `status.${s}` };
    if (b.status !== a.status) {
      out.push({
        comp: id,
        field: 'status',
        from: shownStatus(b.status),
        to: shownStatus(a.status),
      });
    }
    if (b.status !== 'absent' && a.status !== 'absent') {
      if (b.cpu !== a.cpu) {
        out.push({
          comp: id,
          field: 'cpu',
          // a process being created shows no CPU yet (PCB and stage show “—”)
          from: b.status === 'new' ? null : { key: 'status.on', params: { n: b.cpu } },
          to: { key: 'status.on', params: { n: a.cpu } },
        });
      }
      if (b.vruntimeMs !== a.vruntimeMs) {
        out.push({
          comp: id,
          field: 'vruntime',
          from: b.vruntimeMs !== undefined ? { raw: `${b.vruntimeMs.toFixed(1)} ms` } : null,
          to: a.vruntimeMs !== undefined ? { raw: `${a.vruntimeMs.toFixed(1)} ms` } : null,
        });
      }
      if (b.cr3 !== a.cr3) {
        out.push({ comp: id, field: 'cr3', from: rawOrNull(b.cr3), to: rawOrNull(a.cr3) });
      }
      const bFds = new Map(b.fds.map((f) => [f.split(/\s+/)[0]!, f]));
      const aFds = new Map(a.fds.map((f) => [f.split(/\s+/)[0]!, f]));
      for (const fd of new Set([...bFds.keys(), ...aFds.keys()])) {
        const prevF = bFds.get(fd);
        const nextF = aFds.get(fd);
        if (prevF !== nextF) {
          out.push({
            comp: id,
            field: 'fds',
            from: prevF ? { raw: prevF } : null,
            to: nextF ? { raw: nextF } : null,
          });
        }
      }
    }
    if (b.label !== a.label && a.status !== 'absent') {
      out.push({ comp: id, field: 'program', from: { key: b.label }, to: { key: a.label } });
    }
  }
  if (!same(before.pte, after.pte)) {
    out.push({
      comp: 'ram',
      field: 'pte',
      from: fmtPte(before.pte),
      to: fmtPte(after.pte),
    });
  }
  for (const q of ['nvme.sq', 'nvme.cq'] as const) {
    const bq = before.queues[q];
    const aq = after.queues[q];
    // i18n-ok: queue entries are code-like values (raw), shown as they are
    const from = bq && bq.length > 0 ? { raw: bq.join(', ') } : null;
    // i18n-ok: as above
    const to = aq && aq.length > 0 ? { raw: aq.join(', ') } : null;
    if (!same(from, to)) {
      out.push({
        comp: 'disk',
        field: q === 'nvme.sq' ? 'nvmeSq' : 'nvmeCq',
        from,
        to,
      });
    }
  }
  const ids = new Set([...Object.keys(before.cells), ...Object.keys(after.cells)]) as Set<CompId>;
  for (const id of ids) {
    const from = cellShown(before.cells[id]);
    const to = cellShown(after.cells[id]);
    if (!same(from, to)) out.push({ comp: id, field: 'content', from, to });
  }
  if (out.length === 0) {
    // a step that changes nothing visible but a count (a TLB miss, a timer interrupt) lists the
    // count, so the panel never says "no visible state changed" while a counter moves
    for (const k of COUNTERS) {
      if (before.counters[k] !== after.counters[k]) {
        out.push({
          comp: 'counters',
          field: 'counter',
          counter: k,
          from: { raw: String(before.counters[k]) },
          to: { raw: String(after.counters[k]) },
        });
      }
    }
    after.regs.forEach((aReg, i) => {
      const bReg = before.regs[i];
      if (bReg && regChanged(bReg.rip, aReg.rip)) {
        out.push({
          comp: `cpu${i}` as CompId,
          field: 'rip',
          from: rawOrNull(bReg.rip),
          to: rawOrNull(aReg.rip),
        });
      }
    });
  }
  return out;
}
