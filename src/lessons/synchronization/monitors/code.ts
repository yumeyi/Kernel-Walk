import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N; P runs the loop body twice (ops 0–4 and 5–9). */
const P = (i: number) => `//@t1-${i},t1-${i + 5}`;
const C = (i: number) => `//@t2-${i},t3-${i}`;

const body = (guard: 'while' | 'if') => `
pthread_mutex_t m;
pthread_cond_t  notEmpty, notFull;
int count = 0;                          /* the slot holds 0 or 1 item */

void producer(void) {                   /* P: two rounds */
    for (int i = 0; i < 2; i++) {
        lock(&m);                                                  ${P(0)}
        ${guard} (count == 1) wait(&notFull, &m);                   ${P(1)}
        count += 1;                     /* put the item */         ${P(2)}
        signal(&notEmpty);                                         ${P(3)}
        unlock(&m);                                                ${P(4)}
    }
}

void consumer(void) {                   /* C1 and C2: one item each */
    lock(&m);                                                      ${C(0)}
    ${guard} (count == 0) wait(&notEmpty, &m);                      ${C(1)}
    count -= 1;                         /* take the item */        ${C(2)}
    signal(&notFull);                                              ${C(3)}
    unlock(&m);                                                    ${C(4)}
}`;

const SOURCES: Record<ScenarioId, string> = {
  'mesa-while': body('while'),
  'mesa-if': body('if'),
  'hoare-if': body('if'),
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
