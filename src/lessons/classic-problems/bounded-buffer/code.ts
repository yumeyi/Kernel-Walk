import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks pN / cN name the N-th operation of the producer / consumer loop. */
const consumer = (withEmpty: boolean) => `
void consumer(void) {
    for (;;) {
        wait(&full);                    /* wait for an item */         //@c0
        wait(&mutex);                                                  //@c1
        item = buffer[out]; out = (out + 1) % N;                       //@c2
        signal(&mutex);                                                //@c3
${withEmpty ? '        signal(&empty);                 /* one more free slot */       //@c4\n        consume(item);                                                 //@c5' : '        consume(item);                                                 //@c4'}
    }
}`;

const SOURCES: Record<ScenarioId, string> = {
  correct: `
semaphore empty = N;                    /* free slots */
semaphore full  = 0;                    /* filled slots */
semaphore mutex = 1;                    /* protects in, out, buffer */

void producer(void) {
    for (;;) {
        item = produce();                                              //@p0
        wait(&empty);                   /* wait for a free slot */     //@p1
        wait(&mutex);                                                  //@p2
        buffer[in] = item; in = (in + 1) % N;                          //@p3
        signal(&mutex);                                                //@p4
        signal(&full);                  /* one more item */            //@p5
    }
}${consumer(true)}`,
  deadlock: `
semaphore empty = N, full = 0, mutex = 1;

void producer(void) {
    for (;;) {
        item = produce();                                              //@p0
        wait(&mutex);                   /* BUG: lock first ... */      //@p1
        wait(&empty);                   /* ... then wait for a slot */ //@p2
        buffer[in] = item; in = (in + 1) % N;                          //@p3
        signal(&mutex);                                                //@p4
        signal(&full);                                                 //@p5
    }
}${consumer(true)}`,
  overflow: `
semaphore full = 0, mutex = 1;          /* BUG: no "empty" semaphore */

void producer(void) {
    for (;;) {
        item = produce();                                              //@p0
        wait(&mutex);                                                  //@p1
        buffer[in] = item; in = (in + 1) % N;   /* may overwrite! */   //@p2
        signal(&mutex);                                                //@p3
        signal(&full);                                                 //@p4
    }
}${consumer(false)}`,
};

const CACHE = new Map<ScenarioId, MarkedCode>();

export function codeFor(scenario: ScenarioId): MarkedCode {
  let c = CACHE.get(scenario);
  if (!c) {
    c = parseMarkedCode(SOURCES[scenario]);
    CACHE.set(scenario, c);
  }
  return c;
}
