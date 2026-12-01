import { parseMarkedCode, type MarkedCode } from '@/engine/code';

/* Pseudo-C of the analysis the simulator performs. Not meant to compile. */
const SOURCE = `
bool has_cycle(graph *g) {              /* DFS over P→R and R→P edges */
    return find_cycle(g) != NULL;                                   //@cycle
}

verdict analyze(graph *g) {
    bool cycle = has_cycle(g);
    /* a cycle: deadlock for sure only if every resource has ONE instance;
       with several instances we must run the reduction below
       (without a cycle it always succeeds: we run it to show the order) */
    avail[r] = instances[r] - assigned[r];
    while ((p = process_whose_requests_fit(avail)) != NONE) {       //@reduce
        avail += assigned[p];           /* p finishes and releases */ //@reduce
        done[p] = true;
    }
    if (!cycle) return NO_DEADLOCK;     /* no cycle: safe */        //@verdict-none
    return all(done) ? CYCLE_BUT_SAFE : DEADLOCK;                   //@verdict
}`;

let cached: MarkedCode | null = null;
export function codeFor(): MarkedCode {
  cached ??= parseMarkedCode(SOURCE);
  return cached;
}
