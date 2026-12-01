import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N; all three threads run the same code. */
const A = (i: number) => `//@t1-${i},t2-${i},t3-${i}`;

const SOURCES: Record<ScenarioId, string> = {
  broken: `
volatile int lock = 0;                  /* 0 = free */

void thread(void) {
    for (int r = 0; r < 2; r++) {
        while (lock == 1) ;             /* test ... */                 ${A(0)}
        lock = 1;                       /* ... then set: NOT atomic */ ${A(1)}
        /* critical section */                                        ${A(2)}
        lock = 0;                                                     ${A(3)}
    }
}`,
  tas: `
/* atomically: old = *target; *target = true; return old; */
bool test_and_set(bool *target);
bool lock = false;

void thread(void) {
    for (int r = 0; r < 2; r++) {
        while (test_and_set(&lock)) ;   /* one atomic step */          ${A(0)}
        /* critical section */                                        ${A(1)}
        lock = false;                                                 ${A(2)}
    }
}`,
  swap: `
/* atomically exchanges *a and *b */
void swap(bool *a, bool *b);
bool lock = false;

void thread(void) {
    for (int r = 0; r < 2; r++) {
        bool key = true;
        do swap(&lock, &key); while (key);  /* got it when key came back false */ ${A(0)}
        /* critical section */                                        ${A(1)}
        lock = false;                                                 ${A(2)}
    }
}`,
  cas: `
/* atomically: old = *p; if (old == expected) *p = desired; return old; */
int compare_and_swap(int *p, int expected, int desired);
int lock = 0;

void thread(void) {
    for (int r = 0; r < 2; r++) {
        while (compare_and_swap(&lock, 0, 1) != 0) ;                  ${A(0)}
        /* critical section */                                        ${A(1)}
        lock = 0;                                                     ${A(2)}
    }
}`,
  ticket: `
int next = 0, serving = 0;              /* like the numbers at a deli counter */

void thread(void) {
    for (int r = 0; r < 2; r++) {
        int my = fetch_and_add(&next, 1);  /* take a ticket (atomic) */ ${A(0)}
        while (serving != my) ;         /* wait until it is called */  ${A(1)}
        /* critical section */                                        ${A(2)}
        serving++;                      /* call the next ticket */     ${A(3)}
    }
}`,
};

const CACHE = new Map<ScenarioId, MarkedCode>();
export function codeFor(id: ScenarioId): MarkedCode {
  let c = CACHE.get(id);
  if (!c) {
    c = parseMarkedCode(SOURCES[id]);
    CACHE.set(id, c);
  }
  return c;
}
