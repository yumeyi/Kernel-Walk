import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -pthread threads.c  (counter++ is a deliberate race — see the Data region) */
export const code = parseMarkedCode(`
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

int counter = 0;                      /* global: shared */          //@data
_Thread_local int calls = 0;          /* one per thread */          //@tls

void *worker(void *arg) {                                           //@code
    int id = *(int *)arg;             /* local: this thread's stack */ //@stack
    int *slot = malloc(sizeof *slot); /* heap: shared */            //@heap
    *slot = id;
    calls++;                          /* no race: private copy */   //@tls
    counter++;                        /* RACE: shared, unprotected */ //@data
    printf("thread %d\\n", *slot);     /* stdout: shared fd table */ //@files
    free(slot);                                                     //@heap
    return NULL;
}

int main(void) {                                                    //@code
    pthread_t t[3];
    int ids[3];                       /* main's stack */            //@stack
    for (int i = 0; i < 3; i++) {
        ids[i] = i;
        /* new thread: own registers, PC = worker, own stack */
        pthread_create(&t[i], NULL, worker, &ids[i]);               //@regs
    }
    for (int i = 0; i < 3; i++)
        pthread_join(t[i], NULL);
    printf("counter = %d\\n", counter); /* may be < 3! */            //@data,files
    return 0;
}
`);
