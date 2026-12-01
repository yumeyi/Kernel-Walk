import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o shmring shmring.c   (add -lrt on older glibc) */
const SOURCE = `
#define _POSIX_C_SOURCE 200809L
#include <fcntl.h>
#include <stdatomic.h>
#include <stdio.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

#define B 5                               /* buffer size */
struct ring {
    _Atomic unsigned in, out;             /* shared indexes */
    int slot[B];
};

static int produce(struct ring *r, int item) {
    unsigned in = atomic_load_explicit(&r->in, memory_order_relaxed);
    unsigned out = atomic_load_explicit(&r->out, memory_order_acquire);
    if ((in + 1) % B == out) return -1;               /* full: B-1 items at most */  //@full
    r->slot[in] = item;                               //@produce
    atomic_store_explicit(&r->in, (in + 1) % B, memory_order_release);  /* publish the item */  //@produce
    return 0;
}

/* Counter variant: all B slots usable; both sides update count, so it must be atomic. */
struct ring_c {
    _Atomic unsigned count;               /* items in the buffer */
    unsigned in, out;                     /* each used by one side only */
    int slot[B];
};

int produce_count(struct ring_c *r, int item) {
    if (atomic_load_explicit(&r->count, memory_order_acquire) == B) return -1;  /* full */  //@full-count
    r->slot[r->in] = item;                            //@produce-count
    r->in = (r->in + 1) % B;                          //@produce-count
    atomic_fetch_add_explicit(&r->count, 1, memory_order_release);  /* publish the item */  //@produce-count
    return 0;
}

int consume_count(struct ring_c *r, int *item) {
    if (atomic_load_explicit(&r->count, memory_order_acquire) == 0) return -1;  /* empty */  //@empty-count
    *item = r->slot[r->out];                          //@consume-count
    r->out = (r->out + 1) % B;                        //@consume-count
    atomic_fetch_sub_explicit(&r->count, 1, memory_order_release);  //@consume-count
    return 0;
}

static int consume(struct ring *r, int *item) {
    unsigned out = atomic_load_explicit(&r->out, memory_order_relaxed);
    unsigned in = atomic_load_explicit(&r->in, memory_order_acquire);
    if (in == out) return -1;                         /* empty */  //@empty
    *item = r->slot[out];                             //@consume
    atomic_store_explicit(&r->out, (out + 1) % B, memory_order_release);  //@consume
    return 0;
}

int main(void) {                                      //@init
    int fd = shm_open("/ring-demo", O_CREAT | O_RDWR, 0600);   /* a named shared-memory object */
    if (fd < 0 || ftruncate(fd, sizeof(struct ring)) != 0) return 1;
    struct ring *r = mmap(NULL, sizeof *r, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);  /* both processes see it */
    if (r == MAP_FAILED) return 1;
    if (fork() == 0) {                                /* child = consumer */
        for (int got = 0, item; got < 10;)
            if (consume(r, &item) == 0) { printf("consumed %d\\n", item); got++; }
        return 0;
    }
    for (int i = 1; i <= 10;)                         /* parent = producer */
        if (produce(r, i) == 0) i++;
    wait(NULL);
    munmap(r, sizeof *r);
    shm_unlink("/ring-demo");                         /* remove the name */
    return 0;
}
`;

/** The program with the buffer size B shown on the stage (S-ipc-15). */
export function codeFor(b: number) {
  return parseMarkedCode(SOURCE.replace('#define B 5 ', `#define B ${b} `));
}

/** B = 5, the default; check-c compiles this one. */
export const code = codeFor(5);
