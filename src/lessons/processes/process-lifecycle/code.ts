import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o forkloop forkloop.c */
const LOOP_SRC = `
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {                                  //@init
    enum { N = 2 };                               /* the lesson's slider changes this value */
    for (int i = 0; i < N; i++)
        fork();                                   /* every existing process forks: the count doubles */  //@fork
    printf("hello\\n");                            /* printed once by each of the 2^N = 4 processes */  //@print
    while (wait(NULL) > 0) { }                    /* reap children before exiting (not simulated) */  //@end
    return 0;
}
`;

/** The fork-loop source for a given N, so the code panel always matches the simulation. */
export function loopCode(n: number) {
  const count = 2 ** n;
  return parseMarkedCode(
    LOOP_SRC.replace('N = 2', `N = ${n}`).replace('2^N = 4', `2^${n} = ${count}`),
  );
}
const loop = loopCode(2);

/* Compile: gcc -Wall -Wextra -o minishell minishell.c */
const execwait = parseMarkedCode(`
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {                                  //@init
    pid_t pid = fork();                           /* returns 0 in the child, the child's PID in the parent */  //@fork
    if (pid < 0) { perror("fork"); return 1; }
    if (pid == 0) {                               /* ---- child ---- */
        execlp("ls", "ls", (char *)NULL);         /* replaces the program image; same PID */  //@exec
        perror("exec");                           /* only reached if exec failed */
        _exit(127);
    }
    int status;                                   /* ---- parent ---- */
    waitpid(pid, &status, 0);                     /* blocks until the child ends */  //@wait
    if (WIFEXITED(status)) printf("child exited with %d\\n", WEXITSTATUS(status));  //@end
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o zombie zombie.c */
const zombie = parseMarkedCode(`
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/wait.h>

int main(void) {                                  //@init
    pid_t pid = fork();                           //@fork
    if (pid == 0) _exit(7);                       /* the child finishes at once... */  //@exit
    sleep(1);                                     /* ...but the parent has not called wait() yet: */  //@sleep
    printf("parent busy; the child is a zombie (ps shows Z)\\n");  //@print
    int status;
    waitpid(pid, &status, 0);                     /* now the zombie is reaped and its status collected */  //@wait
    printf("status %d\\n", WEXITSTATUS(status));  //@status
    return 0;                                     //@end
}
`);

/* Compile: gcc -Wall -Wextra -o orphan orphan.c */
const orphan = parseMarkedCode(`
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void) {                                  //@init
    pid_t pid = fork();                           //@fork
    if (pid == 0) {                               /* child */
        printf("child: working\\n");               //@print
        sleep(2);                                 /* the parent exits meanwhile */
        printf("child: parent is now %d\\n", getppid());  /* 1 (init), or the PID of a subreaper such as systemd --user in a desktop session */  //@print-ppid
        fflush(stdout);                           /* _exit() skips stdio: flush, or the lines are lost in a file or pipe */  //@child-exit
        _exit(0);                                 /* init or the subreaper reaps it: no zombie */  //@child-exit
    }
    return 0;                                     /* the parent exits without waiting */  //@exit
}                                                 //@end

`);

export const CODE = { loop, execwait, zombie, orphan } as const;
export const FILE = {
  loop: 'forkloop.c',
  execwait: 'minishell.c',
  zombie: 'zombie.c',
  orphan: 'orphan.c',
} as const;
