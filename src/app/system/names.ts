import type { CompId } from '@/system/components';
import type { SystemState } from '@/system/engine';
import type { StringKey } from '@/system/strings';

export { cr3Of } from '@/system/engine';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Names used when a scenario does not relabel a component. */
export const DEFAULT_LABEL: Partial<Record<CompId, StringKey>> = {
  'ram.kernel': 'lbl.ram.kernel',
  'ram.pc': 'lbl.ram.cached',
  'ram.buf': 'lbl.ram.p1buf',
};

/** Display name of a component in the current step (scenario labels, then defaults). */
export function componentName(state: SystemState, id: CompId, t: T): string {
  const part = /^(cpu[01])\.(tlb|cache|timer)$/.exec(id);
  if (part) return `${t(`comp.${part[1] as 'cpu0' | 'cpu1'}`)} ${t(`part.${part[2] as 'tlb'}`)}`;
  if (id === 'p1' || id === 'p2' || id === 'p3') {
    return `${id.toUpperCase()} · ${t(state.procs[id].label)}`;
  }
  return t(state.labels[id] ?? DEFAULT_LABEL[id] ?? (`comp.${id}` as StringKey));
}
