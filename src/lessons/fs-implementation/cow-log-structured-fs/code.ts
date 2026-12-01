import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c cowlfs.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

struct node { long blk; long child[2]; };

extern long alloc_block(void);
extern void write_node(long blk, const struct node *n);
extern struct node read_node(long blk);
extern long live_root;
extern long snapshot_roots[8];
extern int  nsnap;
extern bool reachable_from_any_root(long blk);
extern void free_block(long blk);

/* ---- Copy-on-write: never overwrite, copy the path to the root ---- */
long cow_update(long blk, int depth, int path_bits, const struct node *new_leaf) {
    struct node n = depth == 0 ? *new_leaf : read_node(blk);   /* leaf: the new data */
    if (depth > 0) {
        int which = path_bits & 1;
        n.child[which] = cow_update(n.child[which], depth - 1, path_bits >> 1, new_leaf);  //@copy
    }
    long copy = alloc_block();                         /* the old block is left untouched */  //@copy
    write_node(copy, &n);                                                                  //@copy
    return copy;                                       /* parent points to the copy */     //@copy
}
void cow_commit(long new_root) { live_root = new_root; }   /* one atomic pointer switch */ //@commit

/* A snapshot is just remembering a root. */
void take_snapshot(void) { snapshot_roots[nsnap++] = live_root; }    //@snapshot

/* Space is reclaimed when no root reaches a block any more. */
void reclaim(long blk) {
    if (!reachable_from_any_root(blk)) free_block(blk);              //@free
}

/* ---- Log-structured: everything is appended to the head of the log ---- */
extern long log_head;
extern void log_write(long slot, const void *data);
extern void imap_set(int file, int blk, long slot);

void lfs_write(int file, int blk, const void *data) {
    log_write(log_head, data);                         //@append
    imap_set(file, blk, log_head++);                   /* the old copy becomes garbage */
}

/* The cleaner: read the live blocks of a mostly-dead segment into memory, free the segment, then
   re-append them, so it works even when the log is full (a real LFS keeps clean segments in reserve
   and writes the live blocks there before freeing the old one). */
extern int  pick_victim(void);
extern int  live_blocks_in(int seg, long slots[], int files[], int blks[]);
extern void read_slot(long slot, void *data);
extern void free_segment(int seg);
void clean_one_segment(void) {
    static char data[64][4096];
    long live[64]; int file[64], blk[64];
    int seg = pick_victim();                           //@clean
    int n = live_blocks_in(seg, live, file, blk);      /* blocks the imap still points to */
    for (int i = 0; i < n; i++)
        read_slot(live[i], data[i]);                   /* keep the live blocks in memory */
    free_segment(seg);                                 /* its slots are free again */
    for (int i = 0; i < n; i++)
        lfs_write(file[i], blk[i], data[i]);           /* re-append; the imap now points there */
}
`);
