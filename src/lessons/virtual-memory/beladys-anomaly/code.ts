import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C: what each policy does on a hit and on a fault. Not meant to compile. */
export const code = parseMarkedCode(`
void reference(page_t page) {
    if (in_memory(page)) {                       /* hit: no fault, nothing is evicted */         //@hit
        if (policy == LRU) last_use[page] = now++;  /* only LRU tracks recency */                //@lru-touch
        return;                                                                                   //@hit
    }
    if (free_frames() > 0) {                     /* fault, but a frame is still free */          //@load
        load(page);                                                                               //@load
        return;                                                                                   //@load
    }
    page_t victim;                               /* fault with all frames full: pick one */
    switch (policy) {
    case FIFO: victim = queue_pop_front();   break; /* the page that arrived first */            //@fifo-evict
    case LRU:  victim = argmin_last_use();   break; /* the page unused for the longest time */   //@lru-evict
    case OPT:  victim = argmax_next_use();   break; /* the page needed farthest in the future */ //@opt-evict
    }
    evict(victim);
    load(page);
}
`);
