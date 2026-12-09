import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c pstate.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

enum pstate { NEW, READY, RUNNING, WAITING, READY_SUSPENDED, BLOCKED_SUSPENDED, TERMINATED };

struct pcb { int pid; enum pstate state; };
extern struct pcb *running;                      /* at most one per CPU */
extern void enqueue_ready(struct pcb *p);
extern void dequeue_ready(struct pcb *p);
extern void context_switch_to(struct pcb *p);
extern void swap_out_memory(struct pcb *p);
extern void swap_in_memory(struct pcb *p);

void init_table(void) { }                        //@init

bool admit(struct pcb *p) {                      //@admit
    if (p->state != NEW) return false;           //@admit-no
    p->state = READY; enqueue_ready(p);          /* long-term scheduler lets it in */
    return true;
}
bool dispatch(struct pcb *p) {                   //@dispatch
    if (p->state != READY || running) return false;   /* only a ready process, and only if the CPU is free */ //@dispatch-no
    p->state = RUNNING; running = p; context_switch_to(p);
    return true;
}
bool interrupt(struct pcb *p) {                  //@interrupt
    if (p->state != RUNNING) return false;       /* timer interrupt: back to the ready queue */ //@interrupt-no
    p->state = READY; running = 0; enqueue_ready(p);
    return true;
}
bool io_wait(struct pcb *p) {                    //@ioWait
    if (p->state != RUNNING) return false;       /* only the running process can start waiting */ //@ioWait-no
    p->state = WAITING; running = 0;
    return true;
}
bool io_done(struct pcb *p) {                    //@ioDone
    if (p->state == WAITING) { p->state = READY; enqueue_ready(p); return true; }  //@ioDone-waiting
    if (p->state == BLOCKED_SUSPENDED) { p->state = READY_SUSPENDED; return true; }  //@ioDone-susp
    return false;                                /* the event came for a process that was not waiting */ //@ioDone-no
}
bool exit_process(struct pcb *p) {               //@exit
    if (p->state != RUNNING) return false;       //@exit-no
    p->state = TERMINATED; running = 0;
    return true;
}
bool swap_out(struct pcb *p) {                   //@swapOut
    if (p->state == READY) { p->state = READY_SUSPENDED; dequeue_ready(p); }  //@swapOut-ready
    else if (p->state == WAITING) p->state = BLOCKED_SUSPENDED;  //@swapOut-waiting
    else return false;                           /* this model never swaps out the running process */ //@swapOut-no
    swap_out_memory(p);
    return true;
}
bool swap_in(struct pcb *p) {                    //@swapIn
    if (p->state == READY_SUSPENDED) p->state = READY;  //@swapIn-ready
    else if (p->state == BLOCKED_SUSPENDED) p->state = WAITING;  //@swapIn-blocked
    else return false;                           //@swapIn-no
    swap_in_memory(p);
    if (p->state == READY) enqueue_ready(p);     /* back in the ready queue */
    return true;
}
`);
