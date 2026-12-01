import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -pthread -o scope scope.c */
export const code = parseMarkedCode(`
#include <errno.h>
#include <pthread.h>
#include <stdio.h>

static void *worker(void *arg) {
    (void)arg;
    return NULL;
}

int main(void) {
    pthread_attr_t attr;
    pthread_attr_init(&attr);

    int scope = 0;
    pthread_attr_getscope(&attr, &scope);                //@getscope
    if (scope == PTHREAD_SCOPE_PROCESS)
        puts("Default: PCS (process-contention scope)"); //@pcs-branch
    else
        puts("Default: SCS (system-contention scope)");  //@scs-branch

    int rc = pthread_attr_setscope(&attr, PTHREAD_SCOPE_SYSTEM); //@setscope
    if (rc != 0)
        puts("Could not set SCS");

    /* On 1:1 systems (Linux NPTL, macOS), PCS is unsupported -> ENOTSUP. */
    if (pthread_attr_setscope(&attr, PTHREAD_SCOPE_PROCESS) == ENOTSUP) //@enotsup
        puts("PTHREAD_SCOPE_PROCESS unsupported (ENOTSUP)");

    pthread_t tid;
    if (pthread_create(&tid, &attr, worker, NULL) == 0)  //@create
        pthread_join(tid, NULL);                         //@join

    pthread_attr_destroy(&attr);
    return 0;
}
`);
