import { parseMarkedCode } from '@/engine/code';

/* Pseudocode illustrating Windows 32-level dynamic priority vs Solaris class dispatch table. */
export const code = parseMarkedCode(`
/* --- Windows Priority Scheduler (32 levels: 0..31) --- */
int win_select_next(struct thread *ready_q[32]) {
    for (int p = 31; p >= 16; p--)
        if (!empty(ready_q[p])) return pop(ready_q[p]); //@win-realtime
    for (int p = 15; p >= 1; p--)
        if (!empty(ready_q[p])) return pop(ready_q[p]); //@win-variable
    return pop(ready_q[0]);     /* zero-page thread */  //@win-zero
}

void win_on_io_complete(struct win_thread *t, int boost) {
    if (t->base >= 16) return;  /* RT never boosted */  //@win-rt-skip
    t->curr = max(t->curr, min(15, t->base + boost));   //@win-boost
}

void win_on_quantum_end(struct win_thread *t) {
    if (t->base < 16 && t->curr > t->base)  //@win-decay-check
        t->curr--;              /* decay back to base */ //@win-decay
}

/* --- Solaris Global Priority Table (170 levels: 0..169) --- */
void sol_dispatch(struct sol_thread *t) {
    if (t->prio >= 160)      run_intr(t);               //@sol-intr
    else if (t->prio >= 100) run_rt(t);                 //@sol-rt
    else if (t->prio >= 60)  run_sys(t);                //@sol-sys
    else                     run_ts_ia(t);              //@sol-ts
}

void sol_ts_quantum_expire(struct sol_thread *t) {
    t->prio = ts_table[t->prio].return_from_expire;     //@sol-expire
    t->quantum = ts_table[t->prio].quantum;
}

void sol_ts_wakeup_sleep(struct sol_thread *t) {
    t->prio = ts_table[t->prio].return_from_sleep;      //@sol-sleep
    t->quantum = ts_table[t->prio].quantum;
}
`);
