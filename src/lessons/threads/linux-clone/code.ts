import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o clone_demo clone_demo.c */
export const code = parseMarkedCode(`
#define _GNU_SOURCE
#include <errno.h>
#include <linux/futex.h>
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <unistd.h>

#define STACK_SZ (1024 * 64)

static int child_fn(void *arg) {
    (void)arg;
    /* A raw clone() without CLONE_SETTLS shares the parent's TLS, so the child
       avoids stdio (printf takes locks and uses TLS) and calls write() directly. */
    static const char msg[] = "child task running\\n";
    write(STDOUT_FILENO, msg, sizeof msg - 1);
    return 0;
}

/* Kernel copy_process() rejects inconsistent sharing combinations with -EINVAL. */
static int check_clone_flags(int flags) {
    if ((flags & CLONE_SIGHAND) && !(flags & CLONE_VM)) //@einval-sighand
        return -EINVAL;
    if ((flags & CLONE_THREAD) && !(flags & CLONE_SIGHAND)) //@einval-thread
        return -EINVAL;
    return 0;
}

int main(void) {
    char *stack = malloc(STACK_SZ);                  /* private child stack */ //@private-stack
    if (!stack)
        return 1;

    int flags = 0;
    flags |= CLONE_VM;                               /* share address space */ //@flag-vm
    flags |= CLONE_FS;                               /* share cwd and umask */ //@flag-fs
    flags |= CLONE_FILES;                            /* share open fd table */ //@flag-files
    flags |= CLONE_SIGHAND;                          /* share signal handlers */ //@flag-sighand
    flags |= CLONE_THREAD;                           /* same thread group (TGID) */ //@flag-thread

    if (check_clone_flags(flags) < 0) {
        errno = EINVAL;
        perror("clone");
        free(stack);
        return 1;
    }

    pid_t child_running = 1;
    int call_flags = flags;
    if (flags & CLONE_THREAD)
        call_flags |= CLONE_CHILD_CLEARTID;
    else
        call_flags |= SIGCHLD;

    pid_t tid = clone(child_fn, stack + STACK_SZ, call_flags, NULL, NULL, NULL, &child_running); //@clone-call
    if (tid < 0) {
        perror("clone");
        free(stack);
        return 1;
    }
    if (flags & CLONE_THREAD) {
        /* Kernel zeroes child_running and wakes the futex on thread exit (as pthread_join does). */
        while (__atomic_load_n(&child_running, __ATOMIC_ACQUIRE) != 0)
            syscall(SYS_futex, &child_running, FUTEX_WAIT, 1, NULL, NULL, 0);
    } else {
        waitpid(tid, NULL, 0);
    }
    free(stack);
    return 0;
}
`);
