import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c cachesim.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

struct buf { long block; bool dirty, valid; };

extern struct buf *cache_lookup(long block);          /* hash lookup */
extern struct buf *cache_alloc(long block);           /* may evict the LRU buffer */
extern void disk_read(struct buf *b);
extern void disk_write(struct buf *b);
/* may evict the LRU buffer, but never one of blocks from..to (this read-ahead window) */
extern void start_async_read(long block, long from, long to);
extern void cache_drop(struct buf *b);
extern int cache_size;                                 /* blocks */

struct file { long last_read, last_block; };           /* read-ahead state, per open file */

void init_file(struct file *f) { f->last_read = -2; }  //@init

struct buf *read_block(struct file *f, long block, int ra_window, bool free_behind) {
    bool seq = block == f->last_read + 1;              /* sequential within this file */
    f->last_read = block;
    struct buf *prev = seq && free_behind ? cache_lookup(block - 1) : 0;
    struct buf *b = cache_lookup(block);              //@hit
    if (!b) {                                          /* miss: the caller waits */
        if (prev && !prev->dirty) {                    /* free-behind first: reuse its slot */
            cache_drop(prev);                          //@freebehind-miss
            prev = 0;
        }
        b = cache_alloc(block);
        disk_read(b);                                  //@read
    }
    if (prev && !prev->dirty)                          /* on a hit: before read-ahead too */
        cache_drop(prev);                              //@freebehind
    if (seq)
        for (int k = 1; k <= ra_window && k < cache_size; k++) {
            if (block + k > f->last_block) break;      /* never past end of file */
            if (!cache_lookup(block + k))
                start_async_read(block + k, block, block + ra_window);  //@readahead
        }
    return b;
}

void write_through(long block) {                       /* synchronous write */
    struct buf *b = cache_alloc(block);
    disk_write(b);                                     //@writethrough
}

void write_back(long block) {                          /* asynchronous write */
    struct buf *b = cache_alloc(block);
    b->dirty = true;                                   //@writeback
}

void flush_dirty(struct buf *all[], int n) {
    for (int i = 0; i < n; i++)
        if (all[i]->dirty) { disk_write(all[i]); all[i]->dirty = false; }   //@flush
}
`);
