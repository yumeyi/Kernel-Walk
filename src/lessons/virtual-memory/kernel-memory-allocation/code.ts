import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of a buddy allocator and a slab cache. Not meant to compile. */
export const buddyCode = parseMarkedCode(`
void *buddy_alloc(size_t kb) {
    int want = order_for(kb);                  /* round up to a power of two */             //@request
    if (want < 0) return NULL;                 /* larger than the whole region */           //@toobig
    int k = want;                                                                          //@request
    while (k < MAX_ORDER && list_empty(&free_list[k])) k++;   /* smallest block that fits */ //@request
    if (k == MAX_ORDER) return NULL;           /* no block big enough: fail */              //@fail
    while (k > want) {                         /* split down to the wanted size */          //@split
        block_t *b = list_pop(&free_list[k]);                                              //@split
        k--;                                                                               //@split
        list_push(&free_list[k], b);                       /* left buddy */                //@split
        list_push(&free_list[k], b + block_size(k));       /* right buddy */               //@split
    }
    return list_pop(&free_list[want]);         /* head = lowest address (sorted list) */   //@take
}

void buddy_free(block_t *b, int order) {
    /* the two halves of a split are "buddies": their addresses differ in one bit */        //@free
    while (order < MAX_ORDER - 1) {                                                         //@free
        block_t *buddy = (block_t *)((uintptr_t)b ^ block_bytes(order));                    //@free
        if (!is_free(buddy, order)) break;     /* buddy busy or split further */            //@nomerge
        list_remove(&free_list[order], buddy); /* coalesce with the buddy */                //@merge
        b = min(b, buddy); order++;                                                         //@merge
    }
    list_push(&free_list[order], b);           /* lists are kept sorted by address */       //@insert
}
`);

export const slabCode = parseMarkedCode(`
void *cache_alloc(struct cache *c) {
    struct slab *s = first_partial(c);         /* 1. partial slab: no page needed */       //@alloc
    if (s) { void *o = pop_free_object(s); return o; }                                    //@partial
    s = first_empty(c);                        /* 2. empty slab kept in the cache */      //@empty
    if (s) { void *o = pop_free_object(s); return o; }                                    //@empty
    if (c->nslabs >= c->max_slabs) return NULL;                                           //@limit
    s = new_slab(c, alloc_page());             /* 3. grow: one page → N objects */        //@grow
    return pop_free_object(s);                 /* objects are pre-initialized */           //@take
}

void cache_free(struct cache *c, void *obj) {
    struct slab *s = slab_of(obj);                                                        //@free
    push_free_object(s, obj);                  /* back to its own slab */                 //@free
    if (slab_is_empty(s)) mark_reclaimable(s); /* kept for fast reuse, not freed yet */    //@became-empty
}

void cache_reap(struct cache *c) {
    for_each_slab(c, s)                                                                   //@reap
        if (slab_is_empty(s)) free_page(destroy_slab(s));   /* give pages back */         //@reap
}
`);
