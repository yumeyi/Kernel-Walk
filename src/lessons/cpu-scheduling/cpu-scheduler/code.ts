import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Algorithm } from './engine';

/*
 * Kernel-style C sketches of each policy. Lines tagged //@name are highlighted when the
 * simulator emits the matching event (arrive, select, preempt, quantum, complete, cs, idle,
 * aging, run).
 */

const dispatch = `
/* Pick the next process and give it the CPU. */
void schedule(void) {
    struct proc *next = PICK_NEXT();                //@select
    if (next == NULL) {
        cpu_idle();                                 //@idle
        return;
    }
    if (last_run != NULL && next != last_run)
        context_switch(last_run, next);             //@cs
    current = last_run = next;
}`;

/**
 * Preemptive policies: an arrival (or aging) during a context switch only updates the queue (the
 * switch is not interrupted), so the scheduler checks the ready queue again once it completes.
 */
const dispatchRecheck = (beats: string, requeue: string) => `
/* Pick the next process and give it the CPU. */
void schedule(void) {
    struct proc *next = PICK_NEXT();                //@select
    if (next == NULL) {
        cpu_idle();                                 //@idle
        return;
    }
    if (last_run != NULL && next != last_run) {
        context_switch(last_run, next);             //@cs
        last_run = next;
        /* The ready queue may have changed during the switch: check it now. */
        if (${beats}) {
            ${requeue};${' '.repeat(Math.max(1, 36 - requeue.length))}//@preempt-switch
            schedule();
            return;
        }
    }
    current = last_run = next;
}`;

const exitFn = `
void on_exit(struct proc *p) {
    p->state = TERMINATED;                          //@complete
    current = NULL;
    schedule();
}`;

const tickPlain = `
/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    if (current == NULL) return;
    current->remaining--;                           //@run
    if (current->remaining == 0)
        on_exit(current);
}`;

const SNIPPETS: Record<Algorithm, string> = {
  fcfs: `
/* FCFS: one FIFO ready queue, never preempt. */
#define PICK_NEXT()  dequeue_head(&ready)

void on_arrival(struct proc *p) {
    enqueue_tail(&ready, p);                        //@arrive
}
${tickPlain}
${exitFn}
${dispatch}`,

  sjf: `
/* SJF (non-preemptive): shortest next CPU burst first.
 * Ties: earlier arrival, then lower PID. */
#define PICK_NEXT()  remove_min(&ready, burst)

void on_arrival(struct proc *p) {
    insert(&ready, p);   /* no preemption */        //@arrive
}
${tickPlain}
${exitFn}
${dispatch}`,

  srtf: `
/* SRTF (preemptive SJF): shortest remaining time first. */
#define PICK_NEXT()  remove_min(&ready, remaining)

void on_arrival(struct proc *p) {
    insert(&ready, p);                              //@arrive
    if (current && p->remaining < current->remaining) {
        insert(&ready, current);                    //@preempt
        schedule();
    }
}
${tickPlain}
${exitFn}
${dispatchRecheck('!empty(&ready) && min_remaining(&ready) < next->remaining', 'insert(&ready, next)')}`,

  priority: `
/* Priority (non-preemptive): smaller number = higher priority. */
#define PICK_NEXT()  remove_min(&ready, priority)

void on_arrival(struct proc *p) {
    insert(&ready, p);                              //@arrive
}

/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    for_each(p, &ready)            /* aging */
        if (AGING && ++p->waited == AGING && p->priority > 0) {
            p->waited = 0;
            p->priority--;                          //@aging
        }
    if (current == NULL) return;
    current->remaining--;                           //@run
    if (current->remaining == 0)
        on_exit(current);
}
${exitFn}
${dispatch}`,

  'priority-p': `
/* Priority (preemptive): smaller number = higher priority. */
#define PICK_NEXT()  remove_min(&ready, priority)

void on_arrival(struct proc *p) {
    insert(&ready, p);                              //@arrive
    if (current && p->priority < current->priority) {
        insert(&ready, current);                    //@preempt
        schedule();
    }
}

/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    for_each(p, &ready)            /* aging */
        if (AGING && ++p->waited == AGING && p->priority > 0) {
            p->waited = 0;
            p->priority--;                          //@aging
        }
    if (current == NULL) return;
    current->remaining--;                           //@run
    if (current->remaining == 0) {
        on_exit(current);
    } else if (!empty(&ready) && min_priority(&ready) < current->priority) {
        insert(&ready, current);                    //@preempt-aging
        schedule();
    }
}
${exitFn}
${dispatchRecheck('!empty(&ready) && min_priority(&ready) < next->priority', 'insert(&ready, next)')}`,

  rr: `
/* Round robin: FIFO queue + time quantum. */
#define PICK_NEXT()  dequeue_head(&ready)

void on_arrival(struct proc *p) {
    enqueue_tail(&ready, p);                        //@arrive
}

/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    if (current == NULL) return;
    current->remaining--;                           //@run
    current->used++;
    if (current->remaining == 0) {
        on_exit(current);
    } else if (current->used == QUANTUM) {          //@quantum-check
        current->used = 0;
        if (!empty(&ready)) {
            enqueue_tail(&ready, current);          //@quantum
            schedule();
        }
    }
}
${exitFn}
${dispatch}`,

  mlq: `
/* Multilevel queue: Q0 foreground (RR), Q1 background (FCFS).
 * Fixed priority between queues; a process never changes queue. */
struct proc *PICK_NEXT(void) {
    if (!empty(&ready[0])) return dequeue_head(&ready[0]);
    return dequeue_head(&ready[1]);
}

void on_arrival(struct proc *p) {
    enqueue_tail(&ready[p->queue], p);              //@arrive
    if (current && p->queue < current->queue) {
        enqueue_head(&ready[current->queue], current); //@preempt
        schedule();
    }
}

/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    if (current == NULL) return;
    current->remaining--;                           //@run
    current->used++;
    if (current->remaining == 0) {
        on_exit(current);
    } else if (current->queue == 0 && current->used == QUANTUM) { //@quantum-check
        current->used = 0;
        if (!empty(&ready[0])) {
            enqueue_tail(&ready[0], current);       //@quantum
            schedule();
        }
    }
}
${exitFn}
${dispatchRecheck('next->queue == 1 && !empty(&ready[0])', 'enqueue_head(&ready[1], next)')}`,

  mlfq: `
/* Multilevel feedback queue: Q0 (RR q0) > Q1 (RR q1) > Q2 (FCFS).
 * New processes enter Q0; using a whole quantum demotes a process. */
static const int quantum[3] = { Q0, Q1, INFINITE };

struct proc *PICK_NEXT(void) {
    for (int lv = 0; lv < 3; lv++)
        if (!empty(&ready[lv])) return dequeue_head(&ready[lv]);
    return NULL;
}

void on_arrival(struct proc *p) {
    p->level = 0;
    enqueue_tail(&ready[0], p);                     //@arrive
    if (current && current->level > 0) {
        enqueue_head(&ready[current->level], current); //@preempt
        schedule();
    }
}

/* Timer interrupt: once per time unit. */
void timer_tick(void) {
    if (current == NULL) return;
    current->remaining--;                           //@run
    current->used++;
    if (current->remaining == 0) {
        on_exit(current);
    } else if (current->used == quantum[current->level]) {
        current->used = 0;
        if (current->level < 2) current->level++;   /* demote */
        enqueue_tail(&ready[current->level], current); //@quantum
        schedule();
    }
}
${exitFn}
${dispatchRecheck('next->level > 0 && !empty(&ready[0])', 'enqueue_head(&ready[next->level], next)')}`,
};

const cache = new Map<Algorithm, MarkedCode>();

export function codeFor(a: Algorithm): MarkedCode {
  let c = cache.get(a);
  if (!c) cache.set(a, (c = parseMarkedCode(SNIPPETS[a])));
  return c;
}
