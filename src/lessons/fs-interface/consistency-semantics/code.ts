import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o sharedfile sharedfile.c */
export const code = parseMarkedCode(`
#include <fcntl.h>
#include <unistd.h>

/* What each user's program does; the file system's SEMANTICS decide what
 * the other user observes between these calls. */
int main(void) {                                       //@init
    char buf[64];
    int fd = open("report", O_RDWR);                   //@open
    if (fd < 0) return 1;
    (void)read(fd, buf, sizeof buf);                   //@read
    (void)lseek(fd, 0, SEEK_END);
    (void)write(fd, "x", 1);                           //@write
    close(fd);                                         /* session semantics: flush to server here */  //@close
    return 0;
}
`);
