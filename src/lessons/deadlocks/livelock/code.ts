import { parseMarkedCode, type MarkedCode } from '@/engine/code';

/* Pseudo-C. Thread 1 shown; thread 2 takes b first and a second. Not meant to compile. */
const SOURCE = `
void thread1(void) {
    for (;;) {                          /* identical threads, identical timing: stuck in step */ //@loop
        lock(&a);                       /* first lock */             //@lock
        if (trylock(&b) == 0) {         /* second lock, no waiting */ //@trylock
            use_both();                                              //@work
            unlock(&b); unlock(&a);                                  //@done
            return;                                                  //@done
        }
        unlock(&a);                     /* polite: give way */       //@giveway
        sleep_ticks(backoff());         /* fixed: 1   random: 0..3 */ //@backoff
    }
}`;

let cached: MarkedCode | null = null;
export function codeFor(): MarkedCode {
  cached ??= parseMarkedCode(SOURCE);
  return cached;
}
