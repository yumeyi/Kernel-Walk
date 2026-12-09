import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Compile: gcc -Wall -Wextra -pthread -o forkexec forkexec.c */
const fork = parseMarkedCode(`
#include <pthread.h>
#include <sys/wait.h>
#include <unistd.h>

static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;

static void *worker(void *arg) {
    (void)arg;
    pthread_mutex_lock(&m);                             /* T1 is inside a critical section... */  //@lock
    sleep(1);
    pthread_mutex_unlock(&m);
    return NULL;
}

int main(void) {                                        //@main
    pthread_t t;
    pthread_create(&t, NULL, worker, NULL);             //@create
    usleep(100000);
    pid_t pid = fork();                                 /* ...when the process forks */  //@fork
    if (pid == 0) {
        /* child: ONLY the calling thread exists; m is still locked and nobody can unlock it */  //@child
        /* execl() with a full path is async-signal-safe; execlp() is not (it searches PATH) */
        execl("/bin/echo", "echo", "hello from the new program", (char *)NULL);  /* replaces the whole program image */  //@exec
        _exit(127);
    }
    waitpid(pid, NULL, 0);                              //@wait
    pthread_join(t, NULL);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o cancel_async cancel_async.c */
const async = parseMarkedCode(`
#include <pthread.h>
#include <unistd.h>

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static int a = 100, b = 100;                            /* invariant: a + b == 200 */

static void *worker(void *arg) {
    (void)arg;
    pthread_setcanceltype(PTHREAD_CANCEL_ASYNCHRONOUS, NULL);  /* may be canceled at ANY instruction */  //@type
    for (;;) {
        pthread_mutex_lock(&lock);                      //@lock
        a -= 10;                                        //@debit
        b += 10;                                        /* never reached if canceled after the debit */
        pthread_mutex_unlock(&lock);
    }
    return NULL;
}

int main(void) {                                        //@main
    pthread_t t;
    pthread_create(&t, NULL, worker, NULL);
    usleep(1000);
    pthread_cancel(t);                                  /* usually takes effect immediately */  //@cancel
    pthread_join(t, NULL);
    pthread_mutex_lock(&lock);                          /* BUG: hangs if the cancel hit while T1 held it */  //@relock
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o cancel_deferred cancel_deferred.c */
const deferred = parseMarkedCode(`
#include <pthread.h>
#include <unistd.h>

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static int a = 100, b = 100;                            /* invariant: a + b == 200 */

static void *worker(void *arg) {
    (void)arg;
    for (;;) {                                          /* default type: deferred */
        pthread_mutex_lock(&lock);                      //@lock
        a -= 10;                                        //@debit
        b += 10;                                        //@credit
        pthread_mutex_unlock(&lock);                    //@unlock
        pthread_testcancel();                           /* a safe place to die */  //@point
    }
    return NULL;
}

int main(void) {                                        //@main
    pthread_t t;
    pthread_create(&t, NULL, worker, NULL);             //@create
    usleep(1000);
    pthread_cancel(t);                                  /* only a REQUEST: the thread keeps running */  //@cancel
    pthread_join(t, NULL);                              //@join
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o sigthreads sigthreads.c */
const signal = parseMarkedCode(`
#include <pthread.h>
#include <signal.h>
#include <stdint.h>
#include <unistd.h>

static __thread char me = 'M';                          /* thread-local: which thread am I? */

static void handler(int sig) {                          //@handler
    (void)sig;
    char out[] = {'T', me, ' ', 'h', 'a', 'n', 'd', 'l', 'e', 'd', '\\n'};
    if (write(1, out, sizeof out) < 0) _exit(1);
}

static void *thread_main(void *arg) {
    me = (char)(intptr_t)arg;
    if (me == '2') {
        sigset_t s;
        sigemptyset(&s);
        sigaddset(&s, SIGUSR1);
        pthread_sigmask(SIG_UNBLOCK, &s, NULL);         /* only T2 accepts SIGUSR1 */  //@unblock
    }
    for (;;) sleep(1);
    return NULL;
}

int main(void) {                                        //@main
    signal(SIGUSR1, handler);
    sigset_t s;
    sigemptyset(&s);
    sigaddset(&s, SIGUSR1);
    pthread_sigmask(SIG_BLOCK, &s, NULL);               /* new threads INHERIT this mask */  //@mask
    pthread_t t1, t2;
    pthread_create(&t1, NULL, thread_main, (void *)(intptr_t)'1');  //@create
    pthread_create(&t2, NULL, thread_main, (void *)(intptr_t)'2');  //@create
    usleep(100000);
    kill(getpid(), SIGUSR1);                            /* process-directed: any thread that does not block it */  //@kill
    usleep(100000);
    pthread_kill(t1, SIGUSR1);                          /* thread-directed: T1 blocks it, so it stays pending */  //@tkill
    usleep(100000);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o tls tls.c */
const tls = parseMarkedCode(`
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <unistd.h>

static int shared_err;                                  /* ONE copy for the whole process */
static __thread int tls_err;                            /* one copy PER THREAD (like errno) */

static void *worker(void *arg) {
    int id = (int)(intptr_t)arg;
    shared_err = id;                                    //@write
    tls_err = id;                                       //@write
    usleep(50000);                                      /* meanwhile the other thread runs */
    printf("T%d: shared=%d tls=%d\\n", id, shared_err, tls_err);  //@read
    return NULL;
}

int main(void) {                                        //@main
    pthread_t t1, t2;
    pthread_create(&t1, NULL, worker, (void *)(intptr_t)1);
    usleep(10000);
    pthread_create(&t2, NULL, worker, (void *)(intptr_t)2);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);
    return 0;
}
`);

const BY: Record<ScenarioId, MarkedCode> = { fork, async, deferred, signal, tls };
export const codeFor = (id: ScenarioId): MarkedCode => BY[id];
