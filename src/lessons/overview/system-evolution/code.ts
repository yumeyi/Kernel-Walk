import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c dispatch.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

struct job;
extern struct job *next_in_queue(void);          /* ready queue, FIFO */
extern bool  wants_io(struct job *j);
extern bool  finished(struct job *j);
extern void  run_cpu_for(struct job *j, int ticks);
extern void  start_io(struct job *j);            /* the device works while the CPU does something else */
extern void  requeue(struct job *j);
extern bool  io_done(struct job *j);

void init_system(void) { }                        //@init

/* Batch: one job at a time, the CPU waits during its I/O. */
void batch(struct job *jobs[], int n) {
    for (int i = 0; i < n; i++) {                 //@batch-switch
        while (!finished(jobs[i])) {
            if (wants_io(jobs[i])) while (!io_done(jobs[i])) { /* CPU idle */ } //@batch-idle
            else run_cpu_for(jobs[i], 1);         //@batch-run
        }                                         //@batch-finish
    }
}                                                 //@batch-end

/* Multiprogramming: switch only when the running job blocks. */
void multiprogramming(void) {
    for (;;) {
        struct job *j = next_in_queue();          //@multi-switch
        if (!j) continue;                         /* CPU idle */ //@multi-idle
        run_cpu_for(j, 1000000);                  /* until it blocks or finishes */ //@multi-run
        if (wants_io(j)) start_io(j);             /* then another job gets the CPU */ //@multi-io
        else if (finished(j)) { /* job done */ }  //@multi-finish
    }
}                                                 //@multi-end

/* Time-sharing: also preempt after a quantum. */
void time_sharing(int quantum) {
    for (;;) {
        struct job *j = next_in_queue();          //@timeshare-switch
        if (!j) continue;                         /* CPU idle */ //@timeshare-idle
        run_cpu_for(j, quantum);                  /* a timer interrupt ends the slice */ //@timeshare-run
        if (!finished(j) && !wants_io(j)) requeue(j); //@timeshare-requeue
        else if (wants_io(j)) start_io(j);        //@timeshare-io
        else if (finished(j)) { /* job done */ }  //@timeshare-finish
    }
}                                                 //@timeshare-end
`);
