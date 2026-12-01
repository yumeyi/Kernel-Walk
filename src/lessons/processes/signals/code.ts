import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ScenarioId } from './engine';

/* Compile: gcc -Wall -Wextra -o busyloop busyloop.c */
const defaultCode = parseMarkedCode(`
static volatile unsigned long n;

int main(void) {                                  //@init
    /* no sigaction(): SIGINT keeps its default action, which terminates the process */
    for (;;)                                      /* compute until Ctrl-C */
        n++;                                      //@loop
}

/* Outside this program:                                                                    */
/* (terminal)  Ctrl-C: the tty driver sends SIGINT to the foreground process group          */  //@ctrl-c
/* (kernel)    before returning to user mode: deliver pending, unblocked signals             */  //@deliver
/* (kernel)    default action of SIGINT: terminate the process, no user code runs            */  //@terminate
/* (shell)     wait() reports "killed by SIGINT"; the shell prints nothing, and $? is 130    */
`);

/* Compile: gcc -Wall -Wextra -o sigdemo sigdemo.c */
const sigdemo = parseMarkedCode(`
#define _POSIX_C_SOURCE 200809L
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static volatile sig_atomic_t got_sigint;
static volatile sig_atomic_t usr1_count;

/* Runs asynchronously, interrupting whatever the program was doing: keep it tiny and async-signal-safe. */
static void on_sigint(int signo) {                //@handler
    (void)signo;
    got_sigint = 1;                               /* just set a flag; do the real work in the main loop */
    static const char msg[] = "got SIGINT, cleaning up\\n";
    (void)write(STDOUT_FILENO, msg, sizeof msg - 1);   /* write() is async-signal-safe, printf() is not */
}

static void on_sigusr1(int signo) {               //@usr1-handler
    (void)signo;
    usr1_count++;                                 /* runs once, however many times it was sent while blocked */
}

int main(void) {                                  //@init
    struct sigaction sa;
    memset(&sa, 0, sizeof sa);
    sa.sa_handler = on_sigint;                    /* replace the default action (terminate) */
    sigemptyset(&sa.sa_mask);
    sigaction(SIGINT, &sa, NULL);                 //@install

    struct sigaction su;
    memset(&su, 0, sizeof su);
    su.sa_handler = on_sigusr1;
    sigemptyset(&su.sa_mask);
    sigaction(SIGUSR1, &su, NULL);

    if (sigaction(SIGKILL, &sa, NULL) != 0)       /* SIGKILL and SIGSTOP can never be caught */  //@install-kill
        perror("sigaction(SIGKILL)");             /* EINVAL */  //@kill-fail

    sigset_t block, old;                          /* signal mask: signals to hold back */
    sigemptyset(&block);
    sigaddset(&block, SIGUSR1);
    sigprocmask(SIG_BLOCK, &block, &old);         //@block
    kill(getpid(), SIGUSR1);                      /* sent to ourselves: stays pending */  //@send
    kill(getpid(), SIGUSR1);                      /* a second one merges with the first: standard signals do not queue */  //@send2
    sigprocmask(SIG_SETMASK, &old, NULL);         /* unblocking delivers the pending signal */  //@unblock
    printf("SIGUSR1 handled %d time(s)\\n", (int)usr1_count);   /* prints 1 */  //@usr1-print

    for (int i = 0; i < 3 && !got_sigint; i++)    /* main loop: wait for Ctrl-C */
        pause();                                  //@loop
    return 0;                                     /* got_sigint ends the loop */  //@main-return
}

/* Outside this program:                                                                    */
/* (terminal)  Ctrl-C: the tty driver sends SIGINT to the foreground process group          */  //@ctrl-c
/* (shell)     kill -KILL <pid>: SIGKILL, which no handler or mask can stop                  */  //@sigkill
/* (kernel)    before returning to user mode: deliver pending, unblocked signals             */  //@deliver
/* (kernel)    default action of SIGINT / SIGKILL: terminate the process, no user code runs  */  //@terminate
`);

/** The default-action scenario runs a program that installs no handler at all. */
export const CODE: Record<ScenarioId, MarkedCode> = {
  default: defaultCode,
  handler: sigdemo,
  blocked: sigdemo,
  kill: sigdemo,
};
export const FILE: Record<ScenarioId, string> = {
  default: 'busyloop.c',
  handler: 'sigdemo.c',
  blocked: 'sigdemo.c',
  kill: 'sigdemo.c',
};
