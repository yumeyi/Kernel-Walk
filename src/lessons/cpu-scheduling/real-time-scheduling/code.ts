import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o rt_sched rt_sched.c */
export const code = parseMarkedCode(`
#include <limits.h>
#include <stdio.h>

struct rt_task { int id, period, exec, rem, deadline; };

/* Ties keep the running task (no preemption); otherwise the lower index wins. */
int pick_rm(struct rt_task t[], int n, int running) {
    int best = -1, best_period = INT_MAX;
    for (int i = 0; i < n; i++) {
        if (t[i].rem > 0 && (t[i].period < best_period ||     //@rm-pick
                             (t[i].period == best_period && i == running))) {
            best = i;
            best_period = t[i].period;
        }
    }
    return best;
}

int pick_edf(struct rt_task t[], int n, int running) {
    int best = -1, earliest = INT_MAX;
    for (int i = 0; i < n; i++) {
        if (t[i].rem > 0 && (t[i].deadline < earliest ||      //@edf-pick
                             (t[i].deadline == earliest && i == running))) {
            best = i;
            earliest = t[i].deadline;
        }
    }
    return best;
}

void step_rt(struct rt_task t[], int n, int time, int use_edf, int *running) {
    for (int i = 0; i < n; i++) {
        if (t[i].rem > 0 && t[i].deadline <= time) {    //@miss
            printf("t=%d: T%d missed deadline!\\n", time, t[i].id);
            t[i].rem = 0;
            if (*running == i) *running = -1;
        }
        if (time % t[i].period == 0) {                  //@release
            t[i].rem = t[i].exec;
            t[i].deadline = time + t[i].period;
        }
    }
    int next = use_edf ? pick_edf(t, n, *running) : pick_rm(t, n, *running);
    if (*running >= 0 && next >= 0 && next != *running && t[*running].rem > 0)
        printf("t=%d: preempt T%d -> T%d\\n", time, t[*running].id, t[next].id); //@preempt
    *running = next;
    if (next >= 0) {
        t[next].rem--;
        if (t[next].rem == 0) *running = -1;
    }
    else (void)time;                                    /* CPU idle */ //@idle
}

int main(void) {
    struct rt_task t[2] = { {1, 10, 5, 0, 0}, {2, 16, 7, 0, 0} };
    int running = -1;
    for (int tick = 0; tick < 20; tick++)
        step_rt(t, 2, tick, 1, &running);
    return 0;                                           //@done
}
`);
