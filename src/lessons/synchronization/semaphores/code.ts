import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import { SCENARIO_DEFS, type Impl, type ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N (see SCENARIO_DEFS). */
const THREADS: Record<ScenarioId, string> = {
  mutex: `
semaphore mutex = 1;                    /* binary: 1 = free */

void thread1(void) {
    wait(&mutex);                                                  //@t1-0
    /* critical section */                                         //@t1-1
    signal(&mutex);                                                //@t1-2
}
void thread2(void) {
    wait(&mutex);                                                  //@t2-0
    /* critical section */                                         //@t2-1
    signal(&mutex);                                                //@t2-2
}`,
  pool: `
semaphore pool = 2;                     /* counting: 2 identical resources */

void thread_i(void) {                   /* i = 1, 2, 3 */
    wait(&pool);                                  //@t1-0,t2-0,t3-0
    /* use one resource */                        //@t1-1,t2-1,t3-1
    signal(&pool);                                //@t1-2,t2-2,t3-2
}`,
  order: `
semaphore sync = 0;                     /* 0: "A has not happened yet" */

void thread1(void) {
    A();                                                           //@t1-0
    signal(&sync);                                                 //@t1-1
}
void thread2(void) {
    wait(&sync);                        /* B only after A */       //@t2-0
    B();                                                           //@t2-1
}`,
  deadlock: `
semaphore a = 1, b = 1;

void thread1(void) {
    wait(&a);                                                      //@t1-0
    wait(&b);                                                      //@t1-1
    /* use a and b */                                              //@t1-2
    signal(&b);                                                    //@t1-3
    signal(&a);                                                    //@t1-4
}
void thread2(void) {                    /* opposite order! */
    wait(&b);                                                      //@t2-0
    wait(&a);                                                      //@t2-1
    /* use a and b */                                              //@t2-2
    signal(&a);                                                    //@t2-3
    signal(&b);                                                    //@t2-4
}`,
};

const IMPL: Record<Impl, string> = {
  blocking: `

/* implementation: sleep instead of spinning */
void wait(semaphore *S) {
    S->value--;                                                    //@sem-wait
    if (S->value < 0) {                 /* nothing left: sleep */
        enqueue(self, &S->queue);                                  //@sem-block
        block();                                                   //@sem-block
    }
}
void signal(semaphore *S) {
    S->value++;                                                    //@sem-signal
    if (S->value <= 0)                  /* somebody is asleep */
        wakeup(dequeue(&S->queue));                                //@sem-wakeup
}`,
  spin: `

/* implementation: busy waiting */
void wait(semaphore *S) {
    while (S->value <= 0) ;             /* spin: burns CPU */      //@sem-spin
    S->value--;                         /* atomic with the test */ //@sem-wait
}
void signal(semaphore *S) {
    S->value++;                                                    //@sem-signal
}`,
};

const CACHE = new Map<string, MarkedCode>();

export function codeFor(scenario: ScenarioId, impl: Impl): MarkedCode {
  const k = `${scenario}/${impl}`;
  let c = CACHE.get(k);
  if (!c) {
    // SCENARIO_DEFS is referenced so a renamed scenario fails type-checking here.
    void SCENARIO_DEFS[scenario];
    c = parseMarkedCode(THREADS[scenario] + IMPL[impl]);
    CACHE.set(k, c);
  }
  return c;
}
