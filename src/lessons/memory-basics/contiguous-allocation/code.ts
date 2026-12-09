import { parseMarkedCode, type MarkedCode } from '@/engine/code';

/* Pseudo-C of a simple free-list allocator over a memory map. Not meant to compile. */
const SOURCE = `
hole *choose(int need) {                /* the policy decides which hole */
    hole *h;
    switch (policy) {
    case FIRST: h = first_hole_with(size >= need);                    //@first
                break;
    case BEST:  h = smallest_hole_with(size >= need);                 //@best
                break;
    case WORST: h = largest_hole_with(size >= need);                  //@worst
                break;
    case NEXT:  h = first_hole_with(size >= need, from hole_at(rover)); //@next
                break;
    }
    return h;                           /* NULL: no hole is big enough */
}

int allocate(int pid, int size) {
    int need = min(round_up(size, GRANULARITY), MEMORY_SIZE);  /* rounding = internal waste */
    hole *h = choose(need);
    if (!h) return FAIL;                /* total free may be >= need! */ //@fail
    split(h, need);                     /* leftover stays a hole */    //@alloc
    rover = h->start + need;            /* next fit resumes here */   //@alloc
    return h->start;
}

void release(int pid) {
    mark_free(block_of(pid));                                          //@free
    merge_with_neighbouring_holes();    /* avoid slivers */           //@free
}

void compact(void) {                    /* slide blocks down: costly */ //@compact
    bool moved = false;                                                //@compact
    for (block *b in address order) {                                 //@compact
        if (b->start != next_free_address) moved = true;               //@compact
        move(b, next_free_address);                                    //@compact
    }                                                                  //@compact
    if (moved) rover = 0;               /* next fit restarts at the bottom */ //@compact
}`;

let cached: MarkedCode | null = null;
export function codeFor(): MarkedCode {
  cached ??= parseMarkedCode(SOURCE);
  return cached;
}
