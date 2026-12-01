import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N (R1–R3 share the reader code, W = t4). */
const R = (i: number) => `//@t1-${i},t2-${i},t3-${i}`;
/** The `if` line of a two-line if: lit alone when the test is false and the body is skipped. */
const RIf = (i: number) => `//@t1-${i},t2-${i},t3-${i},t1-${i}-if,t2-${i}-if,t3-${i}-if`;
const W = (i: number) => `//@t4-${i}`;

const SOURCES: Record<ScenarioId, string> = {
  first: `
semaphore mutex = 1;                    /* protects readcount */
semaphore w = 1;                        /* writers vs. readers */
int readcount = 0;

void reader(void) {
    wait(&mutex);                                                  ${R(0)}
    readcount++;                                                   ${R(1)}
    if (readcount == 1)                 /* first reader in ... */  ${RIf(2)}
        wait(&w);                       /* ... locks writers out */ ${R(2)}
    signal(&mutex);                                                ${R(3)}
    /* READ */                                                     ${R(4)}
    wait(&mutex);                                                  ${R(5)}
    readcount--;                                                   ${R(6)}
    if (readcount == 0)                 /* last reader out ... */  ${RIf(7)}
        signal(&w);                     /* ... lets writers in */  ${R(7)}
    signal(&mutex);                                                ${R(8)}
}

void writer(void) {
    wait(&w);                                                      ${W(0)}
    /* WRITE */                                                    ${W(1)}
    signal(&w);                                                    ${W(2)}
}`,
  second: `
semaphore mutex1 = 1, mutex2 = 1;       /* protect readcount / writecount */
semaphore w = 1;                        /* the data */
semaphore r = 1;                        /* closed while a writer waits */
semaphore mutex3 = 1;                   /* lets only one reader queue on r */
int readcount = 0, writecount = 0;

void reader(void) {
    wait(&mutex3);                                                 ${R(0)}
    wait(&r);                           /* blocked if a writer waits */ ${R(1)}
    wait(&mutex1);                                                 ${R(2)}
    readcount++;                                                   ${R(3)}
    if (readcount == 1) wait(&w);                                  ${R(4)}
    signal(&mutex1);                                               ${R(5)}
    signal(&r);                                                    ${R(6)}
    signal(&mutex3);                                               ${R(7)}
    /* READ */                                                     ${R(8)}
    wait(&mutex1);                                                 ${R(9)}
    readcount--;                                                   ${R(10)}
    if (readcount == 0) signal(&w);                                ${R(11)}
    signal(&mutex1);                                               ${R(12)}
}

void writer(void) {
    wait(&mutex2);                                                 ${W(0)}
    writecount++;                                                  ${W(1)}
    if (writecount == 1) wait(&r);      /* first writer closes r */ ${W(2)}
    signal(&mutex2);                                               ${W(3)}
    wait(&w);                                                      ${W(4)}
    /* WRITE */                                                    ${W(5)}
    signal(&w);                                                    ${W(6)}
    wait(&mutex2);                                                 ${W(7)}
    writecount--;                                                  ${W(8)}
    if (writecount == 0) signal(&r);    /* last writer reopens r */ ${W(9)}
    signal(&mutex2);                                               ${W(10)}
}`,
  unsafe: `
semaphore w = 1;

void reader(void) {
    /* READ */         /* BUG: readers do not lock anything */      ${R(0)}
}

void writer(void) {
    wait(&w);                           /* excludes only writers */ ${W(0)}
    /* WRITE */                                                    ${W(1)}
    signal(&w);                                                    ${W(2)}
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
