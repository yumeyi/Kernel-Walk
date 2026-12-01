import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { Input } from './engine';

/* Compile: gcc -Wall -Wextra -pthread -o pool pool.c */
const pool = parseMarkedCode(`
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

#define WORKERS 2
#define QMAX 16                     /* sketch: no overflow check */

typedef void (*task_fn)(int);
static struct { task_fn fn; int arg; } queue[QMAX];
static int head, tail, count, stop;
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;

static void *worker(void *unused) {
    (void)unused;
    for (;;) {
        pthread_mutex_lock(&lock);
        while (count == 0 && !stop)
            pthread_cond_wait(&not_empty, &lock);       /* sleep until a request is queued */
        if (count == 0) { pthread_mutex_unlock(&lock); return NULL; }
        task_fn fn = queue[head].fn;                    //@take
        int arg = queue[head].arg;
        head = (head + 1) % QMAX;
        count--;
        pthread_mutex_unlock(&lock);
        fn(arg);                                        /* serve one request */  //@run
        /* the worker is free again: loop back and take the next request */  //@done
    }
}

static void submit(task_fn fn, int arg) {               //@submit
    pthread_mutex_lock(&lock);
    queue[tail].fn = fn;
    queue[tail].arg = arg;
    tail = (tail + 1) % QMAX;
    count++;
    pthread_cond_signal(&not_empty);                    /* wake one idle worker */
    pthread_mutex_unlock(&lock);
}

static void serve(int id) { printf("served request %d\\n", id); usleep(1000); }

int main(void) {
    pthread_t tid[WORKERS];
    for (int i = 0; i < WORKERS; i++)
        pthread_create(&tid[i], NULL, worker, NULL);    /* created ONCE, reused for every request */  //@init
    for (int r = 0; r < 6; r++)
        submit(serve, r);
    pthread_mutex_lock(&lock);
    stop = 1;                                           /* shutdown: workers drain the queue, then exit */
    pthread_cond_broadcast(&not_empty);
    pthread_mutex_unlock(&lock);
    for (int i = 0; i < WORKERS; i++)
        pthread_join(tid[i], NULL);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -pthread -o perreq perreq.c */
const perRequest = parseMarkedCode(`
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <unistd.h>

static void *handle(void *arg) {
    int id = (int)(intptr_t)arg;
    usleep(1000);                                       /* serve the request */  //@run
    printf("served request %d\\n", id);
    return NULL;                                        /* the thread is destroyed */  //@done
}

int main(void) {                                        //@init
    for (int r = 0; r < 6; r++) {
        /* a request arrives... */                      //@submit
        pthread_t t;
        pthread_create(&t, NULL, handle, (void *)(intptr_t)r);  /* ...and gets a NEW thread: creation cost, no limit on how many */  //@take
        pthread_detach(t);
    }
    pthread_exit(NULL);                                 /* let the detached threads finish */
}
`);

// OpenMP examples: compile with -fopenmp (not part of check-c, which only knows -pthread).
const forStatic = parseMarkedCode(`
#include <omp.h>
#include <stdio.h>

static void process(int i) { printf("iteration %d on thread %d\\n", i, omp_get_thread_num()); }

int main(void) {                                        //@init
    /* static: iterations are split into one contiguous block per thread before the loop starts */
    #pragma omp parallel for schedule(static) num_threads(3)
    for (int i = 0; i < 12; i++)                        //@take
        process(i);                                     //@run
    /* implicit barrier: the loop is over only when every thread has finished its block */  //@done
    return 0;
}
`);

const forDynamic = parseMarkedCode(`
#include <omp.h>
#include <stdio.h>

static void process(int i) { printf("iteration %d on thread %d\\n", i, omp_get_thread_num()); }

int main(void) {                                        //@init
    /* dynamic: an idle thread grabs the next chunk of iterations from a shared queue */
    #pragma omp parallel for schedule(dynamic, 1) num_threads(3)
    for (int i = 0; i < 12; i++)                        //@take
        process(i);                                     //@run
    /* implicit barrier at the end of the loop */       //@done
    return 0;
}
`);

const forkJoin = parseMarkedCode(`
#include <omp.h>
#include <stdio.h>

#define THRESHOLD 4

static long sum(const int *a, int lo, int hi) {
    if (hi - lo <= THRESHOLD) {                         /* small enough: solve directly */
        long s = 0;
        for (int i = lo; i < hi; i++) s += a[i];        //@run
        return s;                                       //@leaf-done
    }
    int mid = (lo + hi) / 2;
    long left, right;
    #pragma omp task shared(left)
    left = sum(a, lo, mid);                             /* FORK: a task another worker may take */  //@take
    right = sum(a, mid, hi);
    #pragma omp taskwait                                /* JOIN: wait for the forked half */  //@join
    return left + right;                                //@done
}

int main(void) {
    int a[16];
    for (int i = 0; i < 16; i++) a[i] = i + 1;
    long total = 0;
    #pragma omp parallel num_threads(4)
    #pragma omp single
    total = sum(a, 0, 16);                              //@init
    printf("sum = %ld\\n", total);
    return 0;
}
`);

export function codeFor(input: Pick<Input, 'mode' | 'schedule'>): MarkedCode {
  switch (input.mode) {
    case 'pool':
      return pool;
    case 'perRequest':
      return perRequest;
    case 'forkJoin':
      return forkJoin;
    default:
      return input.schedule === 'dynamic' ? forDynamic : forStatic;
  }
}
export const codeTitle = (input: Pick<Input, 'mode'>) =>
  ({ pool: 'pool.c', perRequest: 'perreq.c', parallelFor: 'loop.c', forkJoin: 'forkjoin.c' })[
    input.mode
  ];
