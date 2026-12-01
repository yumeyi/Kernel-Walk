import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o mountdemo mountdemo.c */
export const code = parseMarkedCode(`
#include <stdio.h>
#include <sys/mount.h>
#include <sys/stat.h>
#include <unistd.h>

int main(void) {                                         //@init
    /* needs root; /dev/sdb1 holds its own file system */
    if (mount("/dev/sdb1", "/mnt", "vfat", MS_RDONLY, NULL) != 0) {  //@mount
        perror("mount");        /* e.g. EBUSY, ENOENT, EPERM */
        return 1;
    }
    struct stat st;
    /* the kernel finds the mount covering /mnt and continues inside it */
    if (stat("/mnt/photo.jpg", &st) == 0)                //@lookup
        printf("size %lld\\n", (long long)st.st_size);
    if (chdir("/mnt") != 0) return 1;                    /* now we are "inside" the mount */  //@cd-in
    if (umount("/mnt") != 0)                             //@umount-busy
        perror("umount");       /* EBUSY: our cwd keeps the file system in use */
    if (chdir("/") != 0) return 1;                       /* leave it again */  //@cd-out
    return umount("/mnt");                               //@umount
}
`);
