import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c freebits.c -o /dev/null */
const bits = parseMarkedCode(`
#include <stdint.h>

#define NBLOCKS 64
static uint8_t bitmap[NBLOCKS / 8];            /* bit = 1: block is used */

/* Bit vector: scan the map for clear bits. */
int alloc_blocks(int n, int out[]) {            //@init
    int got = 0;
    for (int b = 0; b < NBLOCKS / 8 && got < n; b++) {   //@scan
        if (bitmap[b] == 0xFF) continue;        /* byte full: skip 8 blocks at once */  //@skip
        for (int k = 0; k < 8 && got < n; k++)
            if (!(bitmap[b] & (1u << k))) {
                bitmap[b] |= (uint8_t)(1u << k);                 //@set
                out[got++] = b * 8 + k;                          //@set
            }
    }
    return got == n ? 0 : -1;                   //@done
}
`);

/* Compile: gcc -Wall -Wextra -c freelist.c -o /dev/null */
const list = parseMarkedCode(`
extern int  free_head;                 /* first free block, or -1 */
extern int  read_next_pointer(int blk);/* the pointer is stored in the free block itself */

/* Linked list: every allocation must read the block to learn the next one. */
int alloc_blocks(int n, int out[]) {            //@init
    for (int i = 0; i < n; i++) {
        if (free_head < 0) return -1;           //@fail
        out[i] = free_head;
        free_head = read_next_pointer(free_head);       //@pop
    }
    return 0;                                   //@done
}
`);

/* Compile: gcc -Wall -Wextra -c freegroup.c -o /dev/null */
const grouping = parseMarkedCode(`
#define G 4

struct group_block { int addr[G]; };       /* G-1 free blocks (-1 = unused) + next group block (-1 = none) */
extern struct group_block *read_group(int blk);
extern int group_head;

static struct group_block cur;   /* in-memory copy of the group being used up */
static int next, count;          /* entries of cur handed out / valid (survive between calls) */

/* Grouping: one read yields up to G free block numbers. */
int alloc_blocks(int n, int out[]) {            //@init
    int got = 0;
    while (got < n) {
        if (next == count) {                   /* current group used up: open the next one */
            if (group_head < 0) break;
            cur = *read_group(group_head);                   //@group
            out[got++] = group_head;           /* its list is in memory now, so the index block is free too */
            group_head = cur.addr[G - 1];
            for (count = 0; count < G - 1 && cur.addr[count] >= 0; count++)
                ;                              /* the last group may hold fewer than G-1 blocks */
            next = 0;
            continue;
        }
        out[got++] = cur.addr[next++];         /* a request may end mid-group: the rest stays in cur */
    }
    return got == n ? 0 : -1;                   //@done
}
`);

/* Compile: gcc -Wall -Wextra -c freecount.c -o /dev/null */
const counting = parseMarkedCode(`
struct run { int start, len; };
extern struct run runs[];
extern int nruns;

/* Counting: remember (first free block, number of contiguous free blocks). */
int alloc_blocks(int n, int out[]) {            //@init
    int got = 0;
    for (int r = 0; r < nruns && got < n; r++) {         //@run
        while (runs[r].len > 0 && got < n) {
            out[got++] = runs[r].start++;
            runs[r].len--;
        }
    }
    return got == n ? 0 : -1;                   //@done
}
`);

export const CODE = { bitvector: bits, linked: list, grouping, counting } as const;
export const FILE = {
  bitvector: 'freebits.c',
  linked: 'freelist.c',
  grouping: 'freegroup.c',
  counting: 'freecount.c',
} as const;
