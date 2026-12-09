import { parseMarkedCode } from '@/engine/code';

/* Pseudo-code: not meant to compile. It shows where the kernel calls schedule(). */
export const code = parseMarkedCode(`
/* user programs */
for (;;) crunch_numbers();              /* CPU-bound: one huge burst */  //@cpu-bound
while (read(fd, buf, n) > 0)            /* I/O-bound: blocks, then ... */ //@io-bound
    handle(buf);                        /* ... a tiny burst of CPU */     //@io-bound

/* kernel: the four moments when schedule() may run */
void on_blocking_call(struct task *cur) {                                //@block
    cur->state = WAITING;                                                //@block
    schedule();              /* 1: must choose someone else */           //@block
}
void on_timer_tick(struct task *cur) {                                   //@timeout
    if (preemptive && --cur->quantum == 0) { /* quantum used up */      //@timeout
        cur->state = READY; enqueue(cur);                                //@timeout-preempt
        schedule();          /* 2 */                                     //@timeout-preempt
    }                                                                    //@timeout-preempt
}
void on_io_complete(struct task *t) {                                    //@wake
    t->state = READY; enqueue(t);                                        //@wake
    if (preemptive && t->prio < current->prio) { /* lower = higher */   //@wake
        current->state = READY; enqueue(current);  /* preempted */       //@wake-preempt
        schedule();          /* 3: may preempt */                        //@wake-preempt
    }                                                                    //@wake-preempt
}
void on_exit(struct task *cur) {                                         //@exit
    cur->state = TERMINATED;                                             //@exit
    schedule();              /* 4: must choose someone else */           //@exit
}

void schedule(void) {
    struct task *next = pick_next();     /* the scheduling policy */
    if (next != current)
        dispatch(next);      /* save/restore context, return to user mode */ //@dispatch
}
`);
