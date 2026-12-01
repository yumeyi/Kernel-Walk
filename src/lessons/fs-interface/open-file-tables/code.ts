import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o shareoff shareoff.c */
export const code = parseMarkedCode(`
#include <fcntl.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    char buf[10];                                     //@init
    int fd = open("notes.txt", O_RDONLY);             //@open
    if (fd < 0) return 1;
    (void)read(fd, buf, sizeof buf);                  //@read
    int fd2 = dup(fd);                                //@dup
    pid_t pid = fork();                               //@fork
    if (pid == 0) {
        (void)read(fd, buf, sizeof buf);              /* the child's copy, same offset */  //@read-child
        close(fd);                                    //@close-child
        _exit(0);
    }
    wait(NULL);
    (void)read(fd, buf, sizeof buf);                  /* the parent's original, same offset */  //@read-parent
    (void)read(fd2, buf, sizeof buf);                 /* the duplicate, same offset */  //@read-dup
    close(fd2);                                       //@close-dup
    close(fd);                                        //@close
    return 0;
}
`);
