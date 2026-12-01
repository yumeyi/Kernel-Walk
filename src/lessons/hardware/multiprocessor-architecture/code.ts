import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c mesi.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

enum mesi { INVALID, SHARED, EXCLUSIVE, MODIFIED };
enum bus_op { BUS_RD, BUS_RDX, BUS_UPGR };

struct line { enum mesi state; int data; };
extern bool other_cache_has(long addr, enum mesi *state);
extern void bus_broadcast(enum bus_op op, long addr);
extern void write_back(long addr, int data);

void init_caches(void) { }                                    //@init

/* A core reads. */
int cpu_read(struct line *l, long addr) {
    if (l->state != INVALID) return l->data;                   //@read-hit
    bus_broadcast(BUS_RD, addr);                               /* ask who has it */  //@read-miss
    enum mesi o;
    if (other_cache_has(addr, &o)) l->state = SHARED;          /* both copies now shared */  //@read-shared
    else l->state = EXCLUSIVE;                                 /* the only copy */  //@read-excl
    return l->data;
}

/* A core writes: it must be the only valid copy. */
void cpu_write(struct line *l, long addr, int v) {
    if (l->state == SHARED) bus_broadcast(BUS_UPGR, addr);     //@write-upgr
    else if (l->state == INVALID) bus_broadcast(BUS_RDX, addr);/* read for ownership */  //@write-rdx
    l->data = v;                                               //@write-data
    l->state = MODIFIED;                                       /* memory is now stale */  //@write-data
}

/* A cache snoops the bus and reacts to the other core. */
void snoop(struct line *l, long addr, enum bus_op op) {
    if (l->state == MODIFIED) write_back(addr, l->data);       //@snoop-wb
    if (op == BUS_RD && l->state != INVALID) l->state = SHARED;//@snoop-share
    else if (op != BUS_RD) l->state = INVALID;                 /* someone else will write */  //@snoop-inv
}
`);
