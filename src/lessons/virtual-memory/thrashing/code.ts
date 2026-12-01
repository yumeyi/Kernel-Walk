import { parseMarkedCode, type MarkedCode } from '@/engine/code';

export type Mode = 'curve' | 'workingset' | 'pff';

/* Pseudo-C. Not meant to compile. */
const SOURCES: Record<Mode, string> = {
  curve: `
/* the scheduler's tempting (and wrong) feedback loop */
for (;;) {
    if (cpu_utilization() < LOW) {
        admit_one_more_process();       /* "the CPU is idle, so add work" */
    }                                   /* ... but if the idle time is page-fault I/O,
                                           this takes frames from everybody else */
}`,
  workingset: `
/* working-set model: window of the last DELTA references */
void on_every_reference(proc p, page ref) {
    window[p].push(ref);                /* keep the last DELTA entries */   //@ws
    wss[p] = distinct(window[p]);       /* working-set size */              //@ws
}

void every_so_often(void) {
    int D = sum(wss[p] for all p);      /* total demand for frames */       //@ws
    if (D > m)                          /* more than memory holds */
        suspend_a_process();            /* swap one out entirely */         //@suspend
    else if (D < m - smallest_wss())
        resume_a_process();
}`,
  pff: `
/* page-fault frequency: adjust the allocation, not the policy */
void on_reference(proc p, page pg) {
    bool warm = refs_since_change(p) >= WINDOW; /* else too little history yet */ //@warmup
    if (warm) {
        rate = faults_in_last(WINDOW) / WINDOW; /* counts this reference */  //@pff
        if (rate > UPPER)
            p->frames++;                /* first: it needs more memory */  //@grow
    }
    if (!resident(p, pg))
        load_lru(p, pg);                /* replaces only if no frame is free */ //@load
    if (warm && rate < LOWER && has_idle_frame(p))
        p->frames--;                    /* give an idle frame back */      //@shrink
}`,
};

const CACHE = new Map<Mode, MarkedCode>();
export function codeFor(mode: Mode): MarkedCode {
  let c = CACHE.get(mode);
  if (!c) {
    c = parseMarkedCode(SOURCES[mode]);
    CACHE.set(mode, c);
  }
  return c;
}
