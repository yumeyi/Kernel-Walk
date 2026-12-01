import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c vfsread.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stddef.h>
#include <string.h>
#include <sys/types.h>

struct inode { int ino; long size; int mode; long block[12]; };
struct file  { struct inode *inode; long offset; };

extern struct inode *root_inode(void);
extern struct inode *iget(int ino);                            /* cache, else read inode block */
extern int  dir_lookup(struct inode *dir, const char *name);   /* dentry cache, else directory block */
extern int  may_access(struct inode *i, int want);
extern struct file *alloc_file(struct inode *i);
extern int  install_fd(struct file *f);
extern char *bread(long block);                                /* buffer cache, else disk */

int do_open(const char *path) {                                //@open,init
    struct inode *dir = root_inode();                          //@walk,root
    char buf[256];
    strncpy(buf, path, sizeof buf - 1);
    buf[sizeof buf - 1] = '\\0';
    for (char *name = strtok(buf, "/"); name; name = strtok(NULL, "/")) {
        int ino = dir_lookup(dir, name);                       //@dirblock,dentry
        if (ino < 0) return -1;
        dir = iget(ino);          /* next component's inode */ //@inode
    }
    if (!may_access(dir, 4)) return -1;                        //@perm
    struct file *f = alloc_file(dir);                          //@table
    return install_fd(f);                                      //@fd
}

ssize_t do_read(struct file *f, char *user, size_t n) {        //@read
    long k = f->offset / 4096;                                 //@map
    char *blk = bread(f->inode->block[k]);                     //@dataread
    memcpy(user, blk + f->offset % 4096, n);                   //@copy
    f->offset += (long)n;                                      //@copy
    return (ssize_t)n;                                         //@ret
}
`);
