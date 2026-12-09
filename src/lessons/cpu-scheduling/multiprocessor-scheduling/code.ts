import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { MpMode } from './engine';

/* Compile: gcc -Wall -Wextra -o mp_sched mp_sched.c */
const common = parseMarkedCode(`
#include <stdio.h>

struct task { int id, rem, last_core; };

int dispatch_common(struct task q[], int *qlen, int core, int *migrations) {
    if (*qlen == 0)
        return -1;
    struct task t = q[0];                               //@common-pop
    for (int i = 1; i < *qlen; i++)
        q[i - 1] = q[i];
    (*qlen)--;
    if (t.last_core >= 0 && t.last_core != core)        /* cold L1/L2 cache! */ //@common-migrate
        (*migrations)++;
    t.last_core = core;
    return t.id;
}

int main(void) {
    struct task q[3] = { {1, 6, -1}, {2, 6, -1}, {3, 6, -1} };
    int qlen = 3, migrations = 0;
    printf("CPU 0 picked P%d\\n", dispatch_common(q, &qlen, 0, &migrations)); //@common-done
    return 0;
}
`);

const perCore = parseMarkedCode(`
/* MQMS: each CPU keeps its own ready queue to preserve cache affinity. */
struct task *pick_per_core(int cpu, int soft_affinity, int pull_enabled) {
    struct task *next = pop_head(&ready_q[cpu]);        //@percore-local
    if (next != NULL)
        return next;
    if (!soft_affinity)
        return NULL;                                    /* hard affinity: stay idle */ //@percore-hard
    /* leave the head for an idle owner: it starts that one itself */
    if (pull_enabled && queue_len(&ready_q[1 - cpu]) > (cpu_idle(1 - cpu) ? 1 : 0)) {
        next = steal_tail(&ready_q[1 - cpu]);           /* pull migration */ //@percore-pull
        return next;
    }
    return NULL;
}

void periodic_push_balance(const int load[2]) {
    int heavy = load[0] > load[1] ? 0 : 1;              /* either direction */
    if (load[heavy] - load[1 - heavy] >= 2)
        move_tail(&ready_q[heavy], &ready_q[1 - heavy]); /* push migration */ //@percore-push
}

void on_finish(void) { }                                //@percore-done
`);

const numa = parseMarkedCode(`
/* NUMA-aware scheduler places tasks on the CPU attached to their home memory node. */
int run_one_tick_numa(struct task *t, int cpu) {
    if (t->home_node == cpu) {
        t->remaining--;                                 /* fast local RAM */ //@numa-local
        return 0;
    }
    /* Remote memory traversal across interconnect stalls every few fetches. */
    if (++t->remote_ticks % 3 == 2)                     //@numa-remote
        return 1;                                       /* stalled on remote DRAM */
    t->remaining--;
    return 0;
}

void on_finish(void) { }                                //@numa-done
`);

const hmp = parseMarkedCode(`
/* Heterogeneous (big.LITTLE) asymmetric multiprocessing (AMP / HMP). */
void route_task_hmp(struct task *t) {
    if (t->burst >= 6)
        enqueue(&big_core_q, t);                        /* Big: 2x speed, higher power */ //@hmp-big
    else
        enqueue(&little_core_q, t);                     /* LITTLE: 1x speed, low power */ //@hmp-little
}

/* Every tick: a Big core does 2 units of work, a LITTLE core 1. */
void run_tick_hmp(struct task *t, int core) {
    t->remaining -= (core == BIG) ? 2 : 1;              //@hmp-run
}

/* An idle Big core takes waiting work from the LITTLE core. */
void balance_hmp(void) {
    if (big_core_idle() && !empty(&little_core_q))
        enqueue(&big_core_q, dequeue_tail(&little_core_q));   //@hmp-steal
}

void on_finish(void) { }                                //@hmp-done
`);

const BY_MODE: Record<MpMode, MarkedCode> = {
  common,
  'per-core': perCore,
  numa,
  hmp,
};

export const codeFor = (mode: MpMode): MarkedCode => BY_MODE[mode];
