import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o linkdemo linkdemo.c */
export const code = parseMarkedCode(`
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* cp: a brand-new inode that merely starts with the same bytes */
static int copy_file(const char *from, const char *to) {
    char buf[64];
    ssize_t n;
    int in = open(from, O_RDONLY);                  //@copy
    int out = open(to, O_CREAT | O_WRONLY | O_TRUNC, 0644);  //@copy
    if (in < 0 || out < 0) return -1;
    while ((n = read(in, buf, sizeof buf)) > 0)
        if (write(out, buf, (size_t)n) != n) return -1;
    close(in);
    close(out);
    return 0;
}

int main(void) {                                    //@init
    char buf[64];
    int fd = open("a", O_CREAT | O_WRONLY, 0644);   /* new inode, link count 1 */   //@create
    if (fd < 0) return 1;
    (void)write(fd, "v1", 2);                       /* changes the inode's data */  //@write
    close(fd);

    link("a", "b");                  /* hard link: another name, same inode */      //@link
    symlink("a", "s");               /* symbolic link: a new file holding "a" */    //@symlink
    copy_file("a", "c");             /* independent copy */                         //@copy
    rename("a", "d");                /* only a directory entry changes */           //@rename
    int in = open("s", O_RDONLY);    /* follows the symbolic link(s) */             //@read
    if (in >= 0) {                   /* reached a file: read its data */              //@read-ok
        (void)read(in, buf, sizeof buf);                                              //@read-ok
        close(in);                                                                    //@read-ok
    } else {
        perror("open s");            /* ENOENT: the link dangles; ELOOP: links loop */ //@read-fail
    }
    unlink("b");                     /* drop one name; data stays if links remain */  //@unlink
    return 0;
}
`);
