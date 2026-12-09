import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import { normalizeQuantum } from './engine';

/* Compile: gcc -Wall -Wextra -c timer.c -o /dev/null */
const SOURCE = `
#include <stdbool.h>
#include <stddef.h>

#define QUANTUM_TICKS 2
struct proc;
extern struct proc *current;
extern struct proc *pick_next(void);
extern void context_switch(struct proc *from, struct proc *to);
extern void kill(struct proc *p);
extern void write_timer_register(int ticks);        /* a PRIVILEGED instruction */
extern void idle(void);

void start_system(void) { }                         //@init

/* The kernel loads the timer before handing the CPU to a user program. */
void dispatch(struct proc *p) {
    write_timer_register(QUANTUM_TICKS);            //@load
    current = p;                                    /* ...then switch to user mode and run p */
}

/* The hardware counts down; at zero it raises an interrupt that the program cannot ignore. */
void timer_interrupt(void) {                        //@irq
    struct proc *next = pick_next();
    if (next != current) {
        struct proc *old = current;
        dispatch(next);
        context_switch(old, next);                  //@switch
    } else {
        write_timer_register(QUANTUM_TICKS);        //@irq-same
    }
}

/* A process finishing also hands the CPU back. */
void exit_current(void) {                           //@exit
    struct proc *old = current;
    struct proc *next = pick_next();
    if (next == NULL) { idle(); return; }           /* nothing left to run */  //@idle
    dispatch(next);                                 //@exit-switch
    context_switch(old, next);                      //@exit-switch
}

/* A user program tries to turn the timer off. */
void user_loop(void) {                              /* process A */
    for (;;) { /* hog the CPU */ }                  //@run
}
void user_work(void) { /* B, C: a few ticks of work, then exit */ }  //@work
void user_hack(void) { write_timer_register(0); }   //@try
void fault_handler(struct proc *p) {                //@fault
    kill(p);                                        //@kill
    dispatch(pick_next());                          //@kill-switch
}
void finished(void) { }                             //@done
`;

const cache = new Map<number, MarkedCode>();

/** The program with QUANTUM_TICKS set from the Quantum box (Fix16 L-U02-02). */
export function codeFor(q: number): MarkedCode {
  const n = normalizeQuantum(q);
  let c = cache.get(n);
  if (!c) {
    c = parseMarkedCode(SOURCE.replace('#define QUANTUM_TICKS 2', `#define QUANTUM_TICKS ${n}`));
    cache.set(n, c);
  }
  return c;
}

/** q = 2, the default; check-c compiles this one. */
export const code = codeFor(2);
