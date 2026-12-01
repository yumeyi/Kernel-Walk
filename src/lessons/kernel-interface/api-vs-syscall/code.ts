import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o apidemo apidemo.c */
export const code = parseMarkedCode(`
#include <stdio.h>
#include <stdlib.h>
#include <sys/types.h>
#include <time.h>
#include <unistd.h>

/* Run with:  strace -f ./apidemo  to see the real system calls on your machine. */
int main(void) {
    printf("hello\\n");                  /* line-buffered on a terminal: write() at the newline */  //@printf
                                         /* (allocating stdout's buffer also calls brk the first time) */
    fflush(stdout);                      /* terminal: already empty; file: write() the buffer */  //@flush

    char *p = malloc(100);               /* small: served from the heap arena (brk the first time) */  //@malloc-small
    char *big = malloc(1 << 20);         /* large: a separate mmap'ed region */  //@malloc-large
    if (!p || !big) return 1;
    free(big);                           /* munmap() for an mmap'ed block */  //@free-large
    free(p);                             /* small blocks go back to the arena: no syscall */  //@free-small

    int n = abs(-5);                     /* pure computation */  //@abs
    time_t t = time(NULL);               /* served by the vDSO, no kernel entry */  //@time
    pid_t pid = getpid();                /* a real, tiny system call */  //@getpid

    FILE *f = fopen("data.txt", "r");    /* openat() */  //@fopen
    if (f) {
        char buf[10];
        size_t got = fread(buf, 1, 10, f);   /* first read: fstat + read of a whole buffer */  //@fread
        (void)got;
        fclose(f);                       /* close() */  //@fclose
    }
    sleep(1);                            /* clock_nanosleep(): blocks for one second */  //@sleep
    return (n == 5 && t != 0 && pid > 0) ? 0 : 1;
}
`);
