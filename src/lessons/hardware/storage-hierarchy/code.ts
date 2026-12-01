import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c cachehier.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

struct line { long block; int version; bool dirty; bool valid; };
extern struct line *l1_find(long block);
extern struct line *l2_find(long block);
extern struct line *l1_fill(long block, int version);   /* makes room first: may evict, writing back if dirty */
extern struct line *l2_fill(long block, int version);
extern int mem_read(long block);
extern void write_below(long block, int version);        /* L1 -> L2, L2 -> memory */
extern void init_hierarchy(void);

void reset(void) { init_hierarchy(); }                  //@init

/* Search from the fastest level down; fill the faster levels on the way back. */
int cache_read(long block) {
    struct line *c = l1_find(block);
    if (c) return c->version;                           /* L1 hit: 1 time unit */ //@read-l1
    c = l2_find(block);
    if (c) return l1_fill(block, c->version)->version;  /* L2 hit: 4 units */ //@read-l2
    int v = mem_read(block);                            /* miss: 100 units */ //@read-mem
    c = l1_fill(block, v);                              /* L1's victim is written back first */
    l2_fill(block, v);                                  /* then the block takes its place in L2 */
    return c->version;
}

/* Write-back: only L1 changes now; L2 and memory hold stale data until eviction. */
void cache_write(long block) {
    struct line *c = l1_find(block);
    if (!c) { cache_read(block); c = l1_find(block); }
    c->version++;                                       //@write
    c->dirty = true;                                    /* lower levels are now out of date */
}

/* Making room in a full level: a dirty victim carries the newest data down. */
void evict(struct line *victim) {
    if (victim->dirty)
        write_below(victim->block, victim->version);    /* write-back */ //@writeback
    victim->valid = false;
}

void report_stale(void) { }                             //@coherence
void finished(void) { }                                 //@done
`);
