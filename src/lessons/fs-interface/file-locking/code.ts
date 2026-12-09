import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o lockdemo lockdemo.c */
export const code = parseMarkedCode(`
#include <fcntl.h>
#include <sys/file.h>
#include <unistd.h>

/* flock() locks are advisory. Mandatory locking (removed in Linux 5.15) applied only to
   fcntl() record locks on a file system mounted with -o mand; in the Mandatory tab the
   flock() lines stand for those fcntl(F_SETLKW) requests. Conversions still follow flock():
   the old lock is dropped first (a real fcntl() conversion is atomic). */
int main(void) {
    char buf[64];
    int fd = open("data.db", O_RDWR);          //@init
    if (fd < 0) return 1;

    flock(fd, LOCK_SH);                        /* may wait */  //@lock-sh
    (void)read(fd, buf, sizeof buf);           //@read
    flock(fd, LOCK_EX);                        /* may wait */  //@lock-ex
    (void)write(fd, buf, sizeof buf);          //@write
    flock(fd, LOCK_UN);                        //@unlock
    close(fd);
    return 0;
}
`);
