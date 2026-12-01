import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c fsstructs.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdint.h>

/* ---- on disk ---- */
struct superblock {                 /* volume control block */          //@superblock
    uint32_t magic;                 /* identifies the file-system type */
    uint32_t block_size;            /* e.g. 4096 */
    uint64_t block_count, inode_count;
    uint64_t free_blocks, free_inodes;
    uint64_t inode_table_start;     /* where the inodes begin */
};

struct inode_disk {                 /* file control block */            //@inode
    uint16_t mode;                  /* type + permissions */
    uint32_t uid, gid;
    uint64_t size;
    uint32_t atime, mtime, ctime;
    uint16_t link_count;
    uint32_t direct[12];            /* pointers to data blocks */
};

struct dirent_disk {                /* one directory entry */           //@directory
    uint32_t inode_number;
    char     name[28];
};

/* ---- in memory ---- */
struct mount_entry {                                                    //@mount
    char device[32], mount_point[64];
    struct superblock *sb;          /* in-memory copy */
};

struct open_file {                  /* system-wide open-file table entry */  //@system-open
    struct inode_disk *inode;       /* cached inode */
    uint64_t offset;
    int      refs;
};

struct process_files {              /* per-process table */             //@process-open
    struct open_file *fd[64];
};
`);
