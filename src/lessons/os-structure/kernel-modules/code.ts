import { parseMarkedCode } from '@/engine/code';

/* A minimal Linux character-device module. Build against the kernel headers with a Kbuild Makefile:
 *     obj-m += hello.o
 *     make -C /lib/modules/$(uname -r)/build M=$PWD modules
 * It cannot be compiled as an ordinary user program, so it is not syntax-checked here. */
export const code = parseMarkedCode(`
#include <linux/module.h>
#include <linux/fs.h>
#include <linux/uaccess.h>

static int major;

/* Called through the file_operations table when a program reads /dev/hello. */
static ssize_t hello_read(struct file *f, char __user *buf, size_t n, loff_t *pos)
{
    static const char msg[] = "Hello from the kernel\\n";
    pr_info("hello: read()\\n");                                       //@ops
    return simple_read_from_buffer(buf, n, pos, msg, sizeof msg - 1);
}

static const struct file_operations hello_fops = {
    .owner = THIS_MODULE,          /* the kernel counts users of the module via owner */  //@owner
    .read  = hello_read,           /* function pointer filled in by the module */
};

static int __init hello_init(void)                                    //@init
{
    major = register_chrdev(0, "hello", &hello_fops);   /* make the operations known to the kernel */  //@init
    if (major < 0) return major;
    pr_info("hello: loaded\\n");                                     //@init
    /* "unknown symbol" scenario: this build also calls secret_helper(), */  //@unknown
    /* an internal kernel function that is not exported                  */  //@unknown
    return 0;
}

static void __exit hello_exit(void)                                   //@exit
{
    unregister_chrdev(major, "hello");                  /* must undo everything init did */  //@exit
    pr_info("hello: unloaded\\n");                                   //@exit
}

module_init(hello_init);          /* run by insmod after linking */
module_exit(hello_exit);          /* run by rmmod when the use count is zero */
MODULE_LICENSE("GPL");            /* non-GPL-compatible modules cannot use GPL-only symbols */
MODULE_DESCRIPTION("A minimal example");

/* user side:  sudo insmod hello.ko   -> init_module() system call */             //@insmod
/*             sudo mknod /dev/hello c <major> 0   (no device_create(), so udev makes no node) */
/*             cat /dev/hello          -> open, read, close */
/*             sudo rmmod hello        -> delete_module() system call */            //@rmmod

/* kernel, in init_module(): */
/* check vermagic and, if enforced, the module signature (on a temporary copy) */    //@check
/* then copy the .ko sections into newly allocated kernel memory */                  //@load
/* the in-kernel linker resolves _printk, __register_chrdev, ... against exported symbols */  //@link
/* an unresolved symbol: free everything, fail with "Unknown symbol in module" */    //@load-fail
/* kernel, in delete_module(): use count > 0 -> refuse; rmmod reports "is in use" */  //@busy
/* kernel, in delete_module() after hello_exit(): free the memory, unlink the module */  //@free
`);
