import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o rawwrite rawwrite.c */
export const code = parseMarkedCode(`
#include <errno.h>
#include <string.h>

/* What the libc wrapper for write() does on x86-64 Linux. */
static long raw_syscall3(long nr, long a, long b, long c) {
    long ret;
    __asm__ volatile ("syscall"                              //@syscall
                      : "=a"(ret)                            /* result comes back in rax */
                      : "a"(nr), "D"(a), "S"(b), "d"(c)      /* rax=nr, rdi, rsi, rdx */  //@regs
                      : "rcx", "r11", "memory");             /* clobbered by the instruction */
    return ret;
}

static long my_write(int fd, const void *buf, unsigned long n) {  //@wrapper
    long r = raw_syscall3(1 /* __NR_write */, fd, (long)buf, (long)n);
    if (r < 0 && r >= -4095) {                               /* the kernel returned -errno */
        errno = (int)-r;                                     //@errno
        return -1;
    }
    return r;                                                //@wrapper-ok
}

/* What printf("hi\\n") does inside libc, much simplified: the text goes into
   stdout's buffer, and flushing the buffer calls write(), here my_write. */
static long my_printf(const char *s) {                       //@printf
    static char stdout_buf[64];
    unsigned long n = strlen(s) < sizeof stdout_buf ? strlen(s) : sizeof stdout_buf;
    memcpy(stdout_buf, s, n);                                /* format into the buffer */  //@libc
    return my_write(1, stdout_buf, n);                       /* flush: write(1, buf, 3) */  //@libc
}

int main(void) {                                            //@init
    const char msg[] = "hi\\n";
    long ok = my_printf(msg);                                /* works: returns 3 */  //@main-ok
    long bad = my_write(99, msg, strlen(msg));               /* bad descriptor: -1, errno = EBADF */  //@main-err
    return (ok == 3 && bad == -1 && errno == EBADF) ? 0 : 1;
}

/* ---- kernel side (simplified from Linux) ---- */
#if 0
/* hardware, at the syscall instruction: rcx = user RIP, r11 = RFLAGS, ring 0, jump to LSTAR */  //@enter
SYSCALL_DEFINE3(write, unsigned int, fd, const char __user *, buf, size_t, count)   //@handler
{
    struct fd f = fdget_pos(fd);
    if (!f.file) return -EBADF;                              /* error: no such descriptor */  //@k-ret-err
    return vfs_write(f.file, buf, count, &pos);              /* copy_from_user + driver */  //@k-ret-ok
}
/* entry_SYSCALL_64: swapgs; save registers; call do_syscall_64() */        //@entry
/* do_syscall_64: sys_call_table[rax] -> __x64_sys_write (6.9+: a switch) */  //@table
/* sysret: restore RIP from rcx, RFLAGS from r11, back to ring 3 */            //@sysret
#endif
`);
