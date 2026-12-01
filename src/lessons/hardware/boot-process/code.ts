import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c boot.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stddef.h>

extern void init_hardware(void);
extern int  verify_signature(const void *image);
extern const char *boot_entry_from_nvram(void);
extern void *read_file_from_esp(const char *path);
extern void jump_to(void *entry);
extern void *read_sectors(int lba, int count);
extern void *read_file(const char *path);
extern void boot_linux(void *kernel, void *initrd, const char *cmdline);
extern void setup_memory(void);
extern void setup_interrupts(void);
extern void setup_scheduler(void);
extern void mount_initramfs(void);
extern int  spawn_user_process(const char *path);
extern void load_storage_drivers(void);
extern void mount_root(const char *device);
extern void switch_root_and_exec(const char *path);
extern void start_services(void);
extern void show_login(void);

/* ---- firmware (UEFI) ---- */
void firmware_main(void) {                           /* reset vector */  //@fw-reset
    init_hardware();                                  /* POST: memory, CPU, devices */  //@fw-post
    const char *path = boot_entry_from_nvram();       /* e.g. \\EFI\\grub\\grubx64.efi */  //@fw-entry
    void *efi = read_file_from_esp(path);             /* into RAM */  //@fw-load
    if (!verify_signature(efi)) return;               /* Secure Boot */  //@fw-verify
    jump_to(efi);                                     //@fw-jump
}

/* ---- legacy BIOS: the first sector is the boot code ---- */
void bios_boot(void) {                                /* reset vector */  //@bios-reset
    init_hardware();                                  /* POST */  //@bios-post
    void *mbr = read_sectors(0, 1);                   /* 512 bytes, ends in 0x55AA */  //@bios-mbr
    jump_to(mbr);                                     //@mbr-jump
}

/* ---- MBR boot code: 440 bytes, only enough to load a second stage ---- */
void mbr_code(void) {
    void *stage2 = read_sectors(1, 62);               /* e.g. GRUB's core image */  //@stage2
    jump_to(stage2);                                  //@stage2-jump
}

/* ---- bootloader (e.g. GRUB) ---- */
void bootloader_main(void) {
    void *kernel = read_file("/boot/vmlinuz");        /* found by name: it reads the file system */  //@loadkernel
    void *initrd = read_file("/boot/initrd.img");     /* initramfs */  //@loadkernel
    boot_linux(kernel, initrd, "root=/dev/sda2");     /* jump in, passing the command line */  //@kernel-jump
}

/* ---- kernel start ---- */
void start_kernel(void) {                             //@kernel
    setup_memory();                                   //@setup
    setup_interrupts();                               //@setup
    setup_scheduler();                                //@setup
    mount_initramfs();                                /* unpack into RAM */  //@initramfs
    spawn_user_process("/init");                      /* PID 1, user mode */  //@initramfs
}

/* ---- /init inside the initramfs (user space) ---- */
void initramfs_init(void) {
    load_storage_drivers();                           //@initramfs
    mount_root("/dev/sda2");                          //@mountroot
    switch_root_and_exec("/sbin/init");               /* still PID 1 */  //@spawn-init
}

/* ---- init (systemd) ---- */
void init_main(void) {
    start_services();                                 //@services
    show_login();                                     //@login
}
`);
