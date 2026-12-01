import { parseMarkedCode } from '@/engine/code';

/* Teaching pseudo-C snippets illustrating kernel/user I/O models. Not meant to compile standalone. */

export const blockingCode = parseMarkedCode(`
/* User space */
ssize_t n = read(fd, buf, len);                                               //@blk-call
do_other_work();                       /* only runs after read() returns */   //@blk-work

/* Kernel read handler */
ssize_t dev_read(struct file *f, char *buf, size_t len) {
    wait_event(dev->wq, data_ready(dev));      /* thread blocks until IRQ */  //@blk-sleep
    copy_to_user(buf, dev->kbuf, len);         /* synchronous kernel→user */  //@blk-copy
    return len;                                                               //@blk-return
}
`);

export const nonblockingCode = parseMarkedCode(`
fcntl(fd, F_SETFL, fcntl(fd, F_GETFL) | O_NONBLOCK); /* keep the other flags */ //@nb-flag

for (;;) {
    ssize_t n = read(fd, buf, len);                                           //@nb-call
    if (n >= 0) break;                 /* data ready: kernel copied to buf */ //@nb-ok
    if (errno == EAGAIN) {                                                    //@nb-eagain
        if (work_left()) do_work_slice();                                     //@nb-work
        else wait_poll_interval();     /* or sleep in select()/poll()/epoll */ //@nb-idle
    } else {
        break;                         /* real error, e.g. EIO or EBADF */
    }
}
finish_remaining_work();                                                      //@nb-finish
`);

export const asyncCode = parseMarkedCode(`
struct aiocb cb = { .aio_fildes = fd, .aio_buf = buf, .aio_nbytes = len };    //@aio-prep
aio_read(&cb);                         /* queues request, returns at once */  //@aio-submit
do_other_work();                       /* overlaps wait AND kernel copy */    //@aio-work

/* Kernel/DMA finishes device wait + copy into buf asynchronously */          //@aio-kcopy

const struct aiocb *list[1] = { &cb };
aio_suspend(list, 1, NULL);            /* sleeps until done; at once if done */ //@aio-suspend
ssize_t got = aio_return(&cb);         /* collect the result */               //@aio-reap
`);

export const vectoredCode = parseMarkedCode(`
/* User space: scatter-gather descriptor array (no user-space merge copy) */
struct iovec iov[K] = { { hdr, hdr_len }, { meta, meta_len }, /* ... */ };    //@vec-iov
ssize_t total = writev(fd, iov, K);    /* 1 syscall, atomic on regular file *///@vec-call

/* Kernel writev handler */
ssize_t dev_writev(struct file *f, const struct iovec *iov, int K) {
    for (int i = 0; i < K; i++) {                                           //@vec-gather
        copy_from_user(kbuf, iov[i].iov_base, iov[i].iov_len);              //@vec-gather
    }
    return total;                                                             //@vec-done
}
`);
