import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C of the scheduler's decisions. Not meant to compile. */
const SOURCES: Record<ScenarioId, string> = {
  inversion: `
void schedule(void) {                   /* every tick, and when a task blocks or wakes */
    task *t = highest_effective_priority(ready_queue);                 //@sched
    run(t);
}

void mutex_lock(mutex *m) {
    if (m->owner == NULL) { m->owner = current; return; }              //@lock
    if (PRIORITY_INHERITANCE && current->prio > m->owner->prio)
        m->owner->prio = current->prio; /* L runs as fast as H */      //@inherit
    block(current, m);                  /* H waits for L */            //@lock-block
}

void mutex_unlock(mutex *m) {
    current->prio = current->base_prio; /* drop the borrowed priority */ //@unlock
    m->owner = wake_highest_waiter(m);                                 //@unlock
}`,
  starvation: `
void schedule(void) {                   /* every tick */
    task *t = highest_effective_priority(ready_queue);                 //@sched
    t->waited = 0;                      /* the count restarts when it runs */
    run(t);
}

void on_tick(void) {
    for (task *w : ready_queue) {
        ++w->waited;
        if (AGING && w->waited % AGING_PERIOD == 0)
            w->prio++;                  /* a long wait raises priority */ //@age
    }
}`,
};

const CACHE = new Map<ScenarioId, MarkedCode>();
export function codeFor(id: ScenarioId): MarkedCode {
  let c = CACHE.get(id);
  if (!c) {
    c = parseMarkedCode(SOURCES[id]);
    CACHE.set(id, c);
  }
  return c;
}
