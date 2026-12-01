import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c kernels.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stddef.h>
#include <sys/types.h>

extern int in_page_cache(int fd, void *buf, size_t n);  /* copies the data if it is cached */
extern ssize_t disk_io(int fd, void *buf, size_t n);    /* program the controller; DMA + interrupt */

void init_kernel(void) { }                             //@init
void finished(void) { }                                //@done

/* Monolithic: one kernel address space; every hop is a function call. */
ssize_t mono_fs_read(int fd, void *buf, size_t n);
ssize_t mono_driver(int fd, void *buf, size_t n);

ssize_t sys_read_mono(int fd, void *buf, size_t n) {   //@mono-trap
    ssize_t r = mono_fs_read(fd, buf, n);              /* VFS -> file system */  //@mono-vfs
    return r;                                          /* back to user mode */  //@mono-ret
}
ssize_t mono_fs_read(int fd, void *buf, size_t n) {
    if (in_page_cache(fd, buf, n)) return (ssize_t)n;  //@mono-cache
    return mono_driver(fd, buf, n);                    /* block layer + driver */  //@mono-driver
}
ssize_t mono_driver(int fd, void *buf, size_t n) {
    return disk_io(fd, buf, n);                        //@mono-hw
}

/* Layered: each layer calls only the one below and re-checks its arguments. */
#define CHECK(fd, buf) do { if ((fd) < 0 || (buf) == NULL) return -1; } while (0)
ssize_t file_layer(int fd, void *buf, size_t n);
ssize_t block_layer(int fd, void *buf, size_t n);
ssize_t driver_layer(int fd, void *buf, size_t n);

ssize_t sys_read_layered(int fd, void *buf, size_t n) {    //@layered-trap
    CHECK(fd, buf);                                    //@layered-syscall
    ssize_t r = file_layer(fd, buf, n);                //@layered-syscall
    return r;                                          /* back up through every layer */  //@layered-ret
}
ssize_t file_layer(int fd, void *buf, size_t n) {
    CHECK(fd, buf);                                    //@layered-file
    if (in_page_cache(fd, buf, n)) return (ssize_t)n;  //@layered-file
    return block_layer(fd, buf, n);
}
ssize_t block_layer(int fd, void *buf, size_t n) {
    CHECK(fd, buf);                                    //@layered-block
    return driver_layer(fd, buf, n);                   //@layered-block
}
ssize_t driver_layer(int fd, void *buf, size_t n) {
    CHECK(fd, buf);                                    //@layered-driver
    return disk_io(fd, buf, n);                        //@layered-hw
}

/* Microkernel: the file system and the disk driver are user-space servers. */
struct msg { int op; int fd; void *buf; size_t n; };
extern int ipc_send(int to, struct msg *m);            /* system calls: the kernel copies the */
extern int ipc_recv(int from, struct msg *m);          /* message and switches to another process */
extern ssize_t dev_io(int fd, void *buf, size_t n);    /* system call: device access for a driver */
enum { ANY = -1, FS_SERVER = 1, DISK_SERVER = 2 };

ssize_t micro_read(int fd, void *buf, size_t n) {      /* in the application */
    struct msg m = { .op = 1, .fd = fd, .buf = buf, .n = n };
    ipc_send(FS_SERVER, &m);                           //@micro-send
    ipc_recv(FS_SERVER, &m);                           /* wait for the reply */  //@micro-app
    return (ssize_t)m.n;                               //@micro-app
}
void fs_server(void) {                                 /* a user process */
    struct msg m;
    for (;;) {
        int client = ipc_recv(ANY, &m);                //@micro-fs
        if (!in_page_cache(m.fd, m.buf, m.n)) {        //@micro-fs
            ipc_send(DISK_SERVER, &m);                 //@micro-fsDisk
            ipc_recv(DISK_SERVER, &m);                 //@micro-fsBack
        }
        ipc_send(client, &m);                          //@micro-fsReply
    }
}
void disk_server(void) {                               /* another user process */
    struct msg m;
    for (;;) {
        int client = ipc_recv(ANY, &m);                //@micro-drv
        m.n = (size_t)dev_io(m.fd, m.buf, m.n);        //@micro-hw
        ipc_send(client, &m);                          //@micro-drvReply
    }
}

/* Modular: like monolithic, but the file system and the driver are loadable modules. */
struct fs_ops { ssize_t (*read)(int fd, void *buf, size_t n); };
struct blk_ops { ssize_t (*submit)(int fd, void *buf, size_t n); };
extern struct fs_ops *fs;                              /* set when the module (ext4.ko) loaded */
extern struct blk_ops *blk;                            /* set when the driver module loaded */

ssize_t sys_read_modular(int fd, void *buf, size_t n) {    //@modular-trap
    ssize_t r = fs->read(fd, buf, n);                  /* indirect call into the module */  //@modular-vfs
    return r;                                          //@modular-ret
}
ssize_t fsmod_read(int fd, void *buf, size_t n) {      /* code of the FS module */  //@modular-fsModule
    if (in_page_cache(fd, buf, n)) return (ssize_t)n;  //@modular-fsModule
    return blk->submit(fd, buf, n);                    //@modular-drvModule
}
ssize_t drvmod_submit(int fd, void *buf, size_t n) {   /* code of the driver module */
    return disk_io(fd, buf, n);                        //@modular-hw
}

/* Hybrid: kernel components pass I/O request packets (IRPs), all in kernel mode. */
struct irp { int fd; void *buf; size_t n; ssize_t status; };
extern ssize_t io_call_driver(int driver, struct irp *p);  /* pass the packet down */
extern void io_complete_request(struct irp *p);            /* send it back up the stack */
enum { FS_DRIVER = 1, DISK_DRIVER = 2 };

ssize_t hybrid_read(int fd, void *buf, size_t n) {     //@hybrid-trap
    struct irp p = { .fd = fd, .buf = buf, .n = n };   /* the I/O manager builds an IRP */  //@hybrid-io
    ssize_t r = io_call_driver(FS_DRIVER, &p);         //@hybrid-io
    return r;                                          //@hybrid-ret
}
ssize_t fs_driver_read(struct irp *p) {
    if (in_page_cache(p->fd, p->buf, p->n)) return (ssize_t)p->n;  //@hybrid-fs
    return io_call_driver(DISK_DRIVER, p);             //@hybrid-disk
}
ssize_t disk_driver_read(struct irp *p) {
    p->status = disk_io(p->fd, p->buf, p->n);          //@hybrid-hw
    io_complete_request(p);                            //@hybrid-complete
    return p->status;                                  //@hybrid-complete
}
`);
