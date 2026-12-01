import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c seq.c -o /dev/null */
export const seqCode = parseMarkedCode(`
#include <stdio.h>

typedef struct { int key; char payload[60]; } rec_t;   /* fixed-size record */

/* Sequential: the file position only moves forward. */
int read_kth_seq(FILE *f, long k, rec_t *out) {
    rewind(f);                                   //@seq-init
    for (long i = 1; i <= k; i++)
        if (fread(out, sizeof *out, 1, f) != 1)  /* stdio refills a block at a time */ //@seq-read
            return -1;
    return 0;                                    //@seq-found
}
`);

/* Compile: gcc -Wall -Wextra -c dir.c -o /dev/null */
export const dirCode = parseMarkedCode(`
#include <unistd.h>

typedef struct { int key; char payload[60]; } rec_t;

/* Direct (relative) access: record number -> byte offset. */
int read_kth_direct(int fd, long k, rec_t *out) {
    off_t off = (off_t)(k - 1) * sizeof *out;    //@dir-init
    ssize_t got = pread(fd, out, sizeof *out, off);  /* one seek + read */  //@dir-seek,dir-read
    return got == (ssize_t)sizeof *out ? 0 : -1; //@dir-found
}
`);

/* Compile: gcc -Wall -Wextra -c idx.c -o /dev/null */
export const idxCode = parseMarkedCode(`
#include <unistd.h>

#define FANOUT 8
#define BLOCK  4096
typedef struct { int key; long block; } index_entry_t;   /* first key of a data block */
typedef struct { int lower, upper, count; index_entry_t e[FANOUT]; } index_block_t;  /* count: entries in use */

/* Indexed: binary-search the sorted index blocks, then read one data block. */
int read_by_key(int idx_fd, long idx_blocks, int data_fd, int key, char blk[BLOCK]) {
    long lo = 0, hi = idx_blocks - 1;            //@idx-init
    index_block_t ib;
    while (lo <= hi) {
        long mid = (lo + hi) / 2;
        if (pread(idx_fd, &ib, sizeof ib, mid * (off_t)sizeof ib) != (ssize_t)sizeof ib)  //@idx-search
            return -1;
        if (key < ib.lower) hi = mid - 1;
        else if (key >= ib.upper) lo = mid + 1;
        else {
            int i = ib.count - 1;                /* last entry with e[i].key <= key; the last block may be partly full */
            while (i > 0 && ib.e[i].key > key) i--;
            /* the file's last data block may be short, so any bytes read count */
            return pread(data_fd, blk, BLOCK, ib.e[i].block * (off_t)BLOCK) > 0 ? 0 : -1;  //@idx-read,idx-found
        }
    }
    return -1;
}
`);

export const CODE = { sequential: seqCode, direct: dirCode, indexed: idxCode } as const;
export const FILE = { sequential: 'seq.c', direct: 'dir.c', indexed: 'idx.c' } as const;
