import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -o filestat filestat.c */
export const code = parseMarkedCode(`
#include <stdio.h>
#include <sys/stat.h>

int main(int argc, char *argv[]) {
    struct stat st;
    if (argc < 2 || lstat(argv[1], &st) != 0) {  /* lstat: do not follow symlinks */
        perror("lstat");
        return 1;
    }
    /* the name argv[1] is only the lookup key; it is not in struct stat */   //@name
    printf("inode : %llu on device %llu\\n",                                  //@inode
           (unsigned long long)st.st_ino, (unsigned long long)st.st_dev);
    if (S_ISREG(st.st_mode))      puts("type  : regular file");               //@type-reg
    else if (S_ISDIR(st.st_mode)) puts("type  : directory");                  //@type-dir
    else if (S_ISLNK(st.st_mode)) puts("type  : symbolic link");              //@type-lnk
    else if (S_ISBLK(st.st_mode)) puts("type  : block device");               //@type-blk
    else                          puts("type  : other");
    printf("mode  : %04o\\n", (unsigned)(st.st_mode & 07777));                //@mode
    printf("links : %lu\\n", (unsigned long)st.st_nlink);                     //@links
    printf("owner : uid %u, gid %u\\n",                                       //@owner
           (unsigned)st.st_uid, (unsigned)st.st_gid);
    printf("size  : %lld bytes, %lld x 512-byte blocks\\n",                   //@size
           (long long)st.st_size, (long long)st.st_blocks);
    printf("mtime : %lld\\n", (long long)st.st_mtime);                        //@times
    return 0;
}
`);
