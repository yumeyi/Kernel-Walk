import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N; all three threads run the same code. */
const A = (i: number) => `//@t1-${i},t2-${i},t3-${i}`;

const SOURCES: Record<ScenarioId, string> = {
  correct: `
#define N 3
pthread_mutex_t m;
pthread_cond_t  cv;
int count = 0;                          /* threads that have arrived */
int gen   = 0;                          /* barrier generation (round number) */

void worker(void) {
    for (int round = 0; round < 2; round++) {
        compute();                                                  ${A(0)}
        lock(&m);                                                   ${A(1)}
        int my = gen;                   /* which generation am I in? */ ${A(2)}
        count += 1;                                                 ${A(3)}
        if (count == N) {               /* last one in: open the barrier */ ${A(4)}
            count = 0;                                              ${A(7)}
            gen += 1;                   /* a new generation begins */ ${A(8)}
            broadcast(&cv);                                         ${A(9)}
        } else {
            while (gen == my) wait(&cv, &m);   /* until it changes */ ${A(5)}
        }                                                           ${A(6)}
        unlock(&m);                                                 ${A(10)}
    }
}`,
  broken: `
#define N 3
pthread_mutex_t m;
pthread_cond_t  cv;
int count = 0;                          /* never reset: NOT reusable */

void worker(void) {
    for (int round = 0; round < 2; round++) {
        compute();                                                  ${A(0)}
        lock(&m);                                                   ${A(1)}
        count += 1;                                                 ${A(2)}
        if (count == N) {                                           ${A(3)}
            broadcast(&cv);                                         ${A(6)}
        } else {
            while (count < N) wait(&cv, &m);  /* true only in round 1 */ ${A(4)}
        }                                                           ${A(5)}
        unlock(&m);                                                 ${A(7)}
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
