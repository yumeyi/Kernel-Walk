import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C: r1/r2 stand for the CPU registers each thread uses; not meant to compile. */
export const code = parseMarkedCode(`
int counter = 7;                         /* shared */
pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;

void *thread1(void *arg) {               /* T1: counter++ */
    pthread_mutex_lock(&m);              /* mutex version only */      //@t1-lock
    r1 = counter;                        /* load  */                   //@t1-load
    r1 = r1 + 1;                         /* add   */                   //@t1-compute
    counter = r1;                        /* store */                   //@t1-store
    pthread_mutex_unlock(&m);            /* mutex version only */      //@t1-unlock
    return NULL;
}

void *thread2(void *arg) {               /* T2: counter-- */
    pthread_mutex_lock(&m);              /* mutex version only */      //@t2-lock
    r2 = counter;                        /* load  */                   //@t2-load
    r2 = r2 - 1;                         /* sub   */                   //@t2-compute
    counter = r2;                        /* store */                   //@t2-store
    pthread_mutex_unlock(&m);            /* mutex version only */      //@t2-unlock
    return NULL;
}
`);
