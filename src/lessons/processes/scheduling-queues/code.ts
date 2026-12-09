import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c queues.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stddef.h>

#define MAX_IN_MEMORY 3

struct pcb { int pid; struct pcb *next; };
struct queue { struct pcb *head, *tail; int len; };

extern struct queue job_pool, ready, swapped, disk_q, net_q;
extern struct pcb *running;
extern int in_memory;
extern void enqueue(struct queue *q, struct pcb *p);
extern struct pcb *dequeue(struct queue *q);
extern struct pcb *dequeue_last(struct queue *q);   /* the process that would wait longest to run */
extern void load_into_memory(struct pcb *p);
extern void write_to_disk(struct pcb *p);
extern void context_switch_to(struct pcb *p);

void init_queues(void) { }                           //@init
/* The demo caps the job pool at 8 jobs (an interface limit, not shown). */  //@submit-no
void new_job(struct pcb *p) { enqueue(&job_pool, p); }       //@submit

/* Long-term scheduler: how many processes are allowed into memory (degree of multiprogramming). */
void long_term_admit(void) {                         //@admit
    if (in_memory >= MAX_IN_MEMORY || job_pool.len == 0) return;  //@admit-no
    struct pcb *p = dequeue(&job_pool);
    load_into_memory(p); in_memory++;
    enqueue(&ready, p);
}

/* Short-term scheduler (the dispatch step follows the choice): runs very often, must be fast. */
void short_term_dispatch(void) {                     //@dispatch
    if (running || ready.len == 0) return;  //@dispatch-no
    running = dequeue(&ready);
    context_switch_to(running);
}
void timer_interrupt(void) {                         //@timeout
    if (!running) return;  //@timeout-no
    enqueue(&ready, running); running = NULL;
}
void start_io(struct queue *dev) {                   //@io
    if (!running) return;  //@io-no
    enqueue(dev, running); running = NULL;
}
void io_complete(struct queue *dev) {                //@ioDone
    if (dev->len == 0) return;  //@ioDone-no
    enqueue(&ready, dequeue(dev));
}
void process_exit(void) {                            //@exit
    if (!running) return;  //@exit-no
    running = NULL; in_memory--;
}

/* Medium-term scheduler: swap a process out to relieve memory, bring it back later. */
void medium_term_swap_out(void) {                    //@swapOut
    if (ready.len == 0) return;  //@swapOut-no
    struct pcb *p = dequeue_last(&ready);
    write_to_disk(p); in_memory--;
    enqueue(&swapped, p);
}
void medium_term_swap_in(void) {                     //@swapIn
    if (in_memory >= MAX_IN_MEMORY || swapped.len == 0) return;  //@swapIn-no
    struct pcb *p = dequeue(&swapped);
    load_into_memory(p); in_memory++;
    enqueue(&ready, p);
}
`);
