import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Pseudo-C. Marks tN-i name the i-th operation of thread N. */
const SOURCES: Record<ScenarioId, string> = {
  opposite: `
pthread_mutex_t a, b;

void thread1(void) {
    pthread_mutex_lock(&a);                                         //@t1-0
    pthread_mutex_lock(&b);             /* waits for T2 ... */      //@t1-1
    use_both_resources();                                           //@t1-2
    pthread_mutex_unlock(&b);                                       //@t1-3
    pthread_mutex_unlock(&a);                                       //@t1-4
}
void thread2(void) {
    pthread_mutex_lock(&b);             /* opposite order! */       //@t2-0
    pthread_mutex_lock(&a);             /* ... which waits for T1 */ //@t2-1
    use_both_resources();                                           //@t2-2
    pthread_mutex_unlock(&a);                                       //@t2-3
    pthread_mutex_unlock(&b);                                       //@t2-4
}`,
  ordered: `
pthread_mutex_t a, b;                   /* global order: a before b */

void thread1(void) {
    pthread_mutex_lock(&a);                                         //@t1-0
    pthread_mutex_lock(&b);                                         //@t1-1
    use_both_resources();                                           //@t1-2
    pthread_mutex_unlock(&b);                                       //@t1-3
    pthread_mutex_unlock(&a);                                       //@t1-4
}
void thread2(void) {
    pthread_mutex_lock(&a);             /* same order: waits here */ //@t2-0
    pthread_mutex_lock(&b);                                         //@t2-1
    use_both_resources();                                           //@t2-2
    pthread_mutex_unlock(&b);                                       //@t2-3
    pthread_mutex_unlock(&a);                                       //@t2-4
}`,
  trylock: `
pthread_mutex_t a, b;

void thread1(void) {
retry:
    pthread_mutex_lock(&a);                                         //@t1-0
    if (pthread_mutex_trylock(&b) != 0) {   /* second lock: do not wait */ //@t1-1
        pthread_mutex_unlock(&a);       /* back off, give up a ... */ //@t1-6
        goto retry;                     /* ... and start over */    //@t1-7
    }
    use_both_resources();                                           //@t1-2
    pthread_mutex_unlock(&b);                                       //@t1-3
    pthread_mutex_unlock(&a);                                       //@t1-4
    return;                                                         //@t1-5
}
void thread2(void) {                    /* same code with a and b swapped */
retry:
    pthread_mutex_lock(&b);                                         //@t2-0
    if (pthread_mutex_trylock(&a) != 0) {                           //@t2-1
        pthread_mutex_unlock(&b);                                   //@t2-6
        goto retry;                                                 //@t2-7
    }
    use_both_resources();                                           //@t2-2
    pthread_mutex_unlock(&a);                                       //@t2-3
    pthread_mutex_unlock(&b);                                       //@t2-4
    return;                                                         //@t2-5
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
