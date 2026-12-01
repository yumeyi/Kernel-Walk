import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { LinuxSchedMode } from './engine';

/* Compile: gcc -Wall -Wextra -o cfs_eevdf cfs_eevdf.c */
const cfs = parseMarkedCode(`
#include <stdio.h>

struct sched_entity { int id, weight; double vruntime; };

void on_wakeup_cfs(struct sched_entity *se, double min_vruntime) {
    if (se->vruntime < min_vruntime)
        se->vruntime = min_vruntime;                    /* avoid starving existing tasks */ //@cfs-wakeup
}

int pick_next_cfs(struct sched_entity rb[], int n) {
    int best = 0;
    for (int i = 1; i < n; i++) {
        if (rb[i].vruntime < rb[best].vruntime)         /* leftmost node in RB-tree */ //@cfs-pick
            best = i;
    }
    return best;
}

void tick_cfs(struct sched_entity *curr, double delta_ms) {
    curr->vruntime += delta_ms * (1024.0 / curr->weight); //@cfs-vruntime
}

int main(void) {
    struct sched_entity tasks[2] = { {1, 3121, 0.0}, {2, 1024, 0.0} };
    on_wakeup_cfs(&tasks[1], 0.0);
    int next = pick_next_cfs(tasks, 2);
    tick_cfs(&tasks[next], 1.0);
    printf("P%d vruntime=%.2f\\n", tasks[next].id, tasks[next].vruntime); //@cfs-done
    return 0;
}
`);

const eevdf = parseMarkedCode(`
/* EEVDF (Linux 6.6+): Earliest Eligible Virtual Deadline First. */
struct eevdf_entity {
    int weight, slice, used;
    double vruntime, ve, vd;
};

void on_wakeup_eevdf(struct eevdf_entity *se, double vclock) {
    se->vruntime = vclock;                              //@eevdf-wakeup
    se->ve = vclock;
    se->vd = se->ve + se->slice * (1024.0 / se->weight);
}

struct eevdf_entity *pick_next_eevdf(struct eevdf_entity tasks[], int n, double vclock) {
    struct eevdf_entity *best = NULL;
    for (int i = 0; i < n; i++) {
        if (tasks[i].vruntime <= vclock) {              /* eligible: lag >= 0 */ //@eevdf-eligible
            if (!best || tasks[i].vd < best->vd ||      /* earliest virtual deadline */ //@eevdf-pick
                (tasks[i].vd == best->vd && tasks[i].vruntime < best->vruntime)) /* tie: less vruntime */ //@eevdf-pick
                best = &tasks[i];
        }
    }
    return best;
}

/* Called every 1 ms tick for the running task. */
int tick_eevdf(struct eevdf_entity *curr) {
    curr->vruntime += 1024.0 / curr->weight;            //@eevdf-tick
    if (++curr->used < curr->slice)
        return 0;                                       /* keep the CPU until the slice ends */ //@eevdf-keep
    curr->used = 0;
    curr->ve = curr->vruntime;                          /* slice done: new virtual deadline */ //@eevdf-deadline
    curr->vd = curr->ve + curr->slice * (1024.0 / curr->weight);
    return 1;                                           /* reschedule: pick again */
}

void update_vclock_eevdf(double *vclock, double sum_weights, double delta_ms) {
    *vclock += delta_ms * (1024.0 / sum_weights);       //@eevdf-vclock
}

void on_finish(void) { }                                //@eevdf-done
`);

const BY_MODE: Record<LinuxSchedMode, MarkedCode> = {
  cfs,
  eevdf,
};

export const codeFor = (mode: LinuxSchedMode): MarkedCode => BY_MODE[mode];
