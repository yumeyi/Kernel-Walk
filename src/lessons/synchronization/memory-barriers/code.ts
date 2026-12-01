import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N; fence variants insert mfence(). */
const SOURCES: Record<string, string> = {
  sb: `
int x = 0, y = 0;                       /* shared */

void thread1(void) {
    x = 1;                                                           //@t1-0
    r = y;                                                           //@t1-1
}
void thread2(void) {
    y = 1;                                                           //@t2-0
    r = x;                                                           //@t2-1
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
  'sb-fence': `
int x = 0, y = 0;                       /* shared */

void thread1(void) {
    x = 1;                                                           //@t1-0
    mfence();                           /* drain my store buffer first */ //@t1-1
    r = y;                                                           //@t1-2
}
void thread2(void) {
    y = 1;                                                           //@t2-0
    mfence();                                                        //@t2-1
    r = x;                                                           //@t2-2
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
  mp: `
int x = 0, y = 0;                       /* shared */

void producer(void) {
    x = 1;                              /* the data */               //@t1-0
    y = 1;                              /* the "ready" flag */       //@t1-1
}
void consumer(void) {
    r1 = y;                                                          //@t2-0
    r2 = x;                                                          //@t2-1
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
  'mp-fence': `
int x = 0, y = 0;                       /* shared */

void producer(void) {
    x = 1;                              /* the data */               //@t1-0
    mfence();                                                        //@t1-1
    y = 1;                              /* the "ready" flag */       //@t1-2
}
void consumer(void) {
    r1 = y;                                                          //@t2-0
    r2 = x;                                                          //@t2-1
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
  peterson: `
bool flag[2] = {false, false};  int turn;       /* shared */

void thread(int i) {                    /* j = 1 - i */
    flag[i] = true;                                                  ${'//@t1-0,t2-0'}
    turn = j;                                                        ${'//@t1-1,t2-1'}
    while (flag[j] && turn == j) ;      /* spin */                   ${'//@t1-2,t2-2,t1-3,t2-3,t1-4,t2-4,t1-5,t2-5'}
    /* critical section */                                           ${'//@t1-6,t2-6'}
    flag[i] = false;                                                 ${'//@t1-7,t2-7'}
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
  'peterson-fence': `
bool flag[2] = {false, false};  int turn;       /* shared */

void thread(int i) {                    /* j = 1 - i */
    flag[i] = true;                                                  ${'//@t1-0,t2-0'}
    turn = j;                                                        ${'//@t1-1,t2-1'}
    mfence();                           /* make both stores visible */ ${'//@t1-2,t2-2'}
    while (flag[j] && turn == j) ;      /* spin */                   ${'//@t1-3,t2-3,t1-4,t2-4,t1-5,t2-5,t1-6,t2-6'}
    /* critical section */                                           ${'//@t1-7,t2-7'}
    flag[i] = false;                                                 ${'//@t1-8,t2-8'}
}
/* store buffers: stores wait in a queue and reach memory later */    //@drain`,
};

const CACHE = new Map<string, MarkedCode>();
export function codeFor(id: ScenarioId, fence: boolean): MarkedCode {
  const k = fence ? `${id}-fence` : id;
  let c = CACHE.get(k);
  if (!c) {
    c = parseMarkedCode(SOURCES[k]!);
    CACHE.set(k, c);
  }
  return c;
}
