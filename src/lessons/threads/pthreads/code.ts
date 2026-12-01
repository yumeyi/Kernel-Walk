import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Compile: gcc -Wall -Wextra -pthread -o basic basic.c */
const basic = parseMarkedCode(`
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>

static void *worker(void *arg) {
    int n = (int)(intptr_t)arg;                         /* the value main passed in */  //@read-arg
    return (void *)(intptr_t)(n * n);                   /* delivered to pthread_join */  //@return
}

int main(void) {                                        //@main
    pthread_t tid[2];
    for (int i = 0; i < 2; i++)
        pthread_create(&tid[i], NULL, worker, (void *)(intptr_t)(i + 3));  //@create
    for (int i = 0; i < 2; i++) {
        void *res;
        pthread_join(tid[i], &res);                     /* blocks until tid[i] ends */  //@join
        printf("worker %d returned %d\\n", i, (int)(intptr_t)res);  //@print
    }
    return 0;                                           //@exit
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o bug bug.c */
const bug = parseMarkedCode(`
#include <pthread.h>
#include <stdio.h>

static void *worker(void *arg) {
    int id = *(int *)arg;                               /* read main's variable NOW */  //@read-arg
    printf("thread %d\\n", id);                          //@print
    return NULL;
}

int main(void) {                                        //@main
    pthread_t tid[3];
    int i;
    for (i = 0; i < 3; i++)                             //@loop
        pthread_create(&tid[i], NULL, worker, &i);      /* BUG: every thread gets the same address */  //@create
    for (int j = 0; j < 3; j++)
        pthread_join(tid[j], NULL);                     //@join
    return 0;                                           //@exit
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o fix fix.c */
const fix = parseMarkedCode(`
#include <pthread.h>
#include <stdio.h>

static void *worker(void *arg) {
    int id = *(int *)arg;                               /* reads its own slot */  //@read-arg
    printf("thread %d\\n", id);                          //@print
    return NULL;
}

int main(void) {                                        //@main
    pthread_t tid[3];
    int slot[3];                                        /* one argument per thread, alive until the joins */
    for (int i = 0; i < 3; i++) {                       //@loop
        slot[i] = i;                                    //@slot
        pthread_create(&tid[i], NULL, worker, &slot[i]);  //@create
    }
    for (int j = 0; j < 3; j++)
        pthread_join(tid[j], NULL);                     /* slot[] must outlive the threads */  //@join
    return 0;                                           //@exit
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o detach detach.c */
const detach = parseMarkedCode(`
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static void *worker(void *arg) {
    (void)arg;
    sleep(1);                                           /* slow work */
    puts("worker: done");                               /* never reached: return ends the process first */
    return NULL;
}

int main(void) {                                        //@main
    pthread_t t;
    pthread_create(&t, NULL, worker, NULL);             //@create
    pthread_detach(t);                                  /* never joined; cleaned up when it ends */  //@detach
    puts("main: done");                                 //@print-main
    return 0;                       /* BUG: returning from main calls exit(), killing the worker; pthread_exit(NULL) here would let it finish */  //@exit
}
`);

const BY_SCENARIO: Record<ScenarioId, MarkedCode> = { basic, bug, fix, detach };
export const codeFor = (id: ScenarioId): MarkedCode => BY_SCENARIO[id];
