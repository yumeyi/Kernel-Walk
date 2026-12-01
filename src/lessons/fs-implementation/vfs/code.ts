import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c vfsdispatch.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stddef.h>
#include <sys/types.h>

struct file;
struct file_operations {                               /* one table per file-system type */
    ssize_t (*read)(struct file *, char *, size_t);
    ssize_t (*write)(struct file *, const char *, size_t);
};
struct file { const struct file_operations *f_op; long pos; };

/* --- implementations, one set per file system (simplified stand-ins: Linux fills .read_iter
       with ext4_file_read_iter, generic_file_read_iter for FAT, nfs_file_read) --- */
static ssize_t ext4_read(struct file *f, char *b, size_t n)
{ (void)f; (void)b; return (ssize_t)n; }                //@ext4-read
static ssize_t fat_read(struct file *f, char *b, size_t n)
{ (void)f; (void)b; return (ssize_t)n; }                //@fat-read
static ssize_t nfs_read(struct file *f, char *b, size_t n)
{ (void)f; (void)b; return (ssize_t)n; }                //@nfs-read

const struct file_operations ext4_fops = { .read = ext4_read };
const struct file_operations fat_fops  = { .read = fat_read };
const struct file_operations nfs_fops  = { .read = nfs_read };

/* --- the generic layer: knows nothing about ext4, FAT or NFS --- */
ssize_t vfs_read(struct file *f, char *buf, size_t n) {        //@vfsread
    if (!f->f_op || !f->f_op->read) return -1;
    return f->f_op->read(f, buf, n);                           //@dispatch
}

ssize_t sys_read(struct file *table[], int fd, char *buf, size_t n) {  //@sysread,init
    struct file *f = table[fd];                                 //@fdget
    return f ? vfs_read(f, buf, n) : -1;
}
`);
