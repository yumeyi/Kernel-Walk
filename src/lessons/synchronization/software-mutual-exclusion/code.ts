import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Algo } from './engine';

/* Pseudo-C for process i (j = 1 − i); marks i<k> name the k-th step in PROGRAMS (engine.ts). */
const SOURCES: Record<Algo, string> = {
  turn: `
int turn = 0;                           /* shared */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        while (turn != i) ;             /* wait for my turn */      //@i0
        /* critical section */                                      //@i1
        turn = j;                       /* hand over */             //@i2
        /* remainder section */                                     //@i3
    }
}`,
  'flag-first': `
bool flag[2] = {false, false};          /* shared */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        flag[i] = true;                 /* I want to enter */       //@i0
        while (flag[j]) ;               /* wait while j wants too */ //@i1
        /* critical section */                                      //@i2
        flag[i] = false;                                            //@i3
        /* remainder section */                                     //@i4
    }
}`,
  'check-first': `
bool flag[2] = {false, false};          /* shared */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        while (flag[j]) ;               /* wait until j is out */   //@i0
        flag[i] = true;                 /* ... then claim it */     //@i1
        /* critical section */                                      //@i2
        flag[i] = false;                                            //@i3
        /* remainder section */                                     //@i4
    }
}`,
  peterson: `
bool flag[2] = {false, false};          /* shared */
int turn;                               /* shared */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        flag[i] = true;                 /* I want to enter */       //@i0
        turn = j;                       /* but you go first */      //@i1
        while (flag[j] && turn == j) ;  /* wait */                  //@i2
        /* critical section */                                      //@i3
        flag[i] = false;                                            //@i4
        /* remainder section */                                     //@i5
    }
}`,
  bakery: `
int  choosing[2] = {0, 0};              /* shared */
int  number[2]   = {0, 0};              /* shared: 0 = not interested */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        choosing[i] = 1;                                            //@i0
        t = number[j];                  /* 1 + max of the others */ //@i1
        number[i] = t + 1;              /* take a ticket */         //@i2
        choosing[i] = 0;                                            //@i3
        while (choosing[j]) ;           /* j is still choosing */   //@i4
        while (number[j] != 0 && (number[j], j) < (number[i], i)) ; //@i5
        /* critical section */                                      //@i6
        number[i] = 0;                  /* give the ticket back */  //@i7
        /* remainder section */                                     //@i8
    }
}`,
  'bakery-broken': `
int number[2] = {0, 0};                 /* shared: no choosing[] flag! */

void process(int i) {                   /* j = 1 - i */
    while (1) {
        t = number[j];                  /* 1 + max of the others */ //@i0
        number[i] = t + 1;              /* take a ticket */         //@i1
        while (number[j] != 0 && (number[j], j) < (number[i], i)) ; //@i2
        /* critical section */                                      //@i3
        number[i] = 0;                  /* give the ticket back */  //@i4
        /* remainder section */                                     //@i5
    }
}`,
};

const CACHE = new Map<Algo, MarkedCode>();

export function codeFor(algo: Algo): MarkedCode {
  let c = CACHE.get(algo);
  if (!c) {
    c = parseMarkedCode(SOURCES[algo]);
    CACHE.set(algo, c);
  }
  return c;
}
