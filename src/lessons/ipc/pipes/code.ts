import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o pipedemo pipedemo.c */
const basic = parseMarkedCode(`
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {                                  //@init
    int fd[2];
    if (pipe(fd) != 0) return 1;                  /* fd[0] = read end, fd[1] = write end */  //@pipe
    pid_t pid = fork();                           /* the child inherits both descriptors */  //@fork
    if (pid == 0) {                               /* ---- child: the reader ---- */
        close(fd[1]);                             /* close the write end it does not use */  //@close-child-write
        char buf[64];
        ssize_t n = read(fd[0], buf, sizeof buf - 1);   /* blocks until data or EOF */  //@read
        if (n > 0) { buf[n] = '\\0'; printf("child read: %s\\n", buf); }
        while (read(fd[0], buf, sizeof buf) > 0) { }    /* returns 0 once all write ends are closed */  //@eof
        close(fd[0]);
        return 0;
    }
    close(fd[0]);                                 /* ---- parent: the writer; close the read end */  //@close-parent-read
    const char *msg = "hello";
    write(fd[1], msg, strlen(msg));               //@write
    close(fd[1]);                                 /* without this the child would never see EOF */  //@close-parent-write
    wait(NULL);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o pipeleak pipeleak.c */
const leak = parseMarkedCode(`
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {                                  //@init
    int fd[2];
    if (pipe(fd) != 0) return 1;                  //@pipe
    if (fork() == 0) {                            /* child: reader */           //@fork
        /* BUG: forgot close(fd[1]) — the child itself still holds a write end */  //@forgot
        char buf[64];
        while (read(fd[0], buf, sizeof buf) > 0)  /* never returns 0: a writer (itself!) still exists */  //@read
            printf("got data\\n");
        return 0;
    }
    close(fd[0]);                                 /* the parent does close its read end */  //@close-parent-read
    write(fd[1], "hello", 5);                     //@write
    close(fd[1]);                                 /* parent closes its end, but the child's copy remains */  //@close-parent-write
    wait(NULL);                                   /* waits forever */
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o minishell minishell.c */
const shell = parseMarkedCode(`
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

/* Runs:  ls | wc -l */
int main(void) {                                  //@init
    int fd[2];
    pipe(fd);                                     //@pipe
    pid_t a = fork();                             //@fork
    if (a == 0) {                                 /* left side: ls */
        dup2(fd[1], STDOUT_FILENO);               /* stdout now goes into the pipe */  //@dup2
        close(fd[0]); close(fd[1]);               /* the originals are no longer needed */  //@close-all
        execlp("ls", "ls", (char *)NULL);         //@exec
        _exit(127);
    }
    pid_t b = fork();                             //@fork
    if (b == 0) {                                 /* right side: wc -l */
        dup2(fd[0], STDIN_FILENO);                /* stdin now comes from the pipe */  //@dup2-wc
        close(fd[0]); close(fd[1]);               //@close-all
        execlp("wc", "wc", "-l", (char *)NULL);   //@exec
        _exit(127);
    }
    close(fd[0]); close(fd[1]);                   /* the shell keeps neither end, or wc would never see EOF */  //@close-all
    waitpid(a, NULL, 0);                          /* ls exits: its write end closes */  //@ls-exit
    waitpid(b, NULL, 0);                          //@eof
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o fifodemo fifodemo.c */
const fifo = parseMarkedCode(`
#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

#define PATH "/tmp/demo.fifo"

int main(void) {                                  //@init
    mkfifo(PATH, 0600);                           /* a pipe with a name in the file system */  //@mkfifo
    if (fork() == 0) {                            /* unrelated processes could do this too */  //@fork
        int w = open(PATH, O_WRONLY);             /* blocks until some process opens the read end */  //@open
        write(w, "hi there", 8);                  //@write
        close(w);                                 //@close-w
        return 0;
    }
    int r = open(PATH, O_RDONLY);                 /* the other end */  //@open-r
    char buf[32];
    ssize_t n = read(r, buf, sizeof buf - 1);     //@read
    if (n > 0) { buf[n] = '\\0'; printf("reader got: %s\\n", buf); }
    while (read(r, buf, sizeof buf) > 0) { }      /* returns 0 (EOF) once writer closes */  //@eof
    close(r);
    wait(NULL);
    unlink(PATH);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o sigpipe sigpipe.c */
const sigpipe = parseMarkedCode(`
#include <signal.h>
#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {                                  //@init
    signal(SIGPIPE, SIG_IGN);                     /* default action: SIGPIPE kills the writer */  //@sig-ign
    int fd[2];
    if (pipe(fd) != 0) return 1;                  //@pipe
    pid_t pid = fork();                           //@fork
    if (pid == 0) {                               /* ---- child: reads one message ---- */
        close(fd[1]);                             //@close-child-write
        char buf[64];
        ssize_t n = read(fd[0], buf, sizeof buf - 1);   //@read
        if (n > 0) { buf[n] = '\\0'; printf("child read: %s\\n", buf); }
        return 0;                                 /* exit closes the last read end */  //@child-exit
    }
    close(fd[0]);                                 //@close-parent-read
    write(fd[1], "hello", 5);                     //@write
    waitpid(pid, NULL, 0);                        /* now no process has a read end */  //@waitpid
    if (write(fd[1], "again", 5) < 0)             /* SIGPIPE (ignored), then -1, errno EPIPE */  //@epipe
        perror("write");                          /* write: Broken pipe */
    close(fd[1]);
    return 0;
}
`);

/* Compile: gcc -Wall -Wextra -o nonblock nonblock.c */
const nonblock = parseMarkedCode(`
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

static char buf[65536];

static void try_write(int fd, size_t len) {
    ssize_t n = write(fd, buf, len);
    if (n < 0 && errno == EAGAIN) printf("write(%zu): EAGAIN\\n", len);  //@eagain
    else printf("write(%zu) = %zd\\n", len, n);  //@wrote
}

int main(void) {                                  //@init
    int fd[2];
    if (pipe(fd) != 0) return 1;                  /* Linux: 16 pages, 65536 bytes */  //@pipe
    fcntl(fd[1], F_SETFL, fcntl(fd[1], F_GETFL) | O_NONBLOCK);  /* keep the other flags; write() on fd[1] never blocks now */  //@nonblock
    try_write(fd[1], 61440);                      /* fits */  //@w-fit
    try_write(fd[1], 8192);                       /* > PIPE_BUF, 4096 free: partial */  //@w-partial
    try_write(fd[1], 100);                        /* full: EAGAIN, not blocking */  //@w-full
    read(fd[0], buf, 2048);                       /* 2048 bytes free */  //@drain1
    try_write(fd[1], 4096);                       /* <= PIPE_BUF: all or nothing */  //@w-atomic
    read(fd[0], buf, 2048);                       /* 4096 bytes free */  //@drain2
    try_write(fd[1], 4096);                       /* written in one piece */  //@w-whole
    return 0;
}
`);

export const CODE = { basic, leak, shell, fifo, sigpipe, nonblock } as const;
export const FILE = {
  basic: 'pipedemo.c',
  leak: 'pipeleak.c',
  shell: 'minishell.c',
  fifo: 'fifodemo.c',
  sigpipe: 'sigpipe.c',
  nonblock: 'nonblock.c',
} as const;
